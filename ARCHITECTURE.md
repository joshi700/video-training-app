# Training Platform — Architecture & Data Model

**Product:** Paid online training platform (corporate/skills courses) with a Cornerstone-style course player: video lessons, transcripts/CC, sequential gating, inline assessments with instant feedback, progress tracking, and completion certificates.

**Stack:** Next.js (App Router, TypeScript) · PostgreSQL + Prisma · Mux for video · Razorpay for payments · Vercel for hosting · Resend for email.

---

## 1. System overview

```
┌─────────────┐      ┌──────────────────────────────┐      ┌──────────────┐
│   Learner   │─────▶│   Next.js app (Vercel)       │─────▶│  PostgreSQL  │
│  (browser)  │      │                              │      │  (Neon/RDS)  │
└─────────────┘      │  /            marketing      │      └──────────────┘
                     │  /courses     catalog        │
┌─────────────┐      │  /learn/...   course player  │      ┌──────────────┐
│    Admin    │─────▶│  /admin       course builder │─────▶│  Mux (video) │
│  (browser)  │      │  /api/webhooks razorpay+mux  │      └──────────────┘
└─────────────┘      └──────────────────────────────┘      ┌──────────────┐
                                                            │   Razorpay   │
                                                            └──────────────┘
```

Everything runs inside one Next.js app — no separate backend service needed at this scale. Server Actions / route handlers talk to Postgres via Prisma. Video never touches your server: admins upload directly to Mux, learners stream from Mux with signed URLs.

## 2. Content model

The hierarchy mirrors what you saw in the Cornerstone player:

**Course → Module → Lesson**, where a lesson is one of three types:

- `VIDEO` — a Mux asset with captions and a transcript
- `ARTICLE` — rich text / slides content
- `QUIZ` — an assessment with questions, options, pass threshold

```prisma
// prisma/schema.prisma (core content tables)

model Course {
  id          String   @id @default(cuid())
  slug        String   @unique
  title       String
  description String
  thumbnail   String?
  priceInr    Int                    // paise; 0 = free preview course
  status      CourseStatus @default(DRAFT)   // DRAFT | PUBLISHED | ARCHIVED
  modules     Module[]
  enrollments Enrollment[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Module {
  id        String   @id @default(cuid())
  courseId  String
  course    Course   @relation(fields: [courseId], references: [id])
  title     String
  sortOrder Int
  lessons   Lesson[]

  @@unique([courseId, sortOrder])
}

model Lesson {
  id            String     @id @default(cuid())
  moduleId      String
  module        Module     @relation(fields: [moduleId], references: [id])
  title         String
  type          LessonType // VIDEO | ARTICLE | QUIZ
  sortOrder     Int
  isFreePreview Boolean    @default(false)

  // VIDEO
  muxAssetId    String?
  muxPlaybackId String?
  durationSec   Int?
  transcript    String?    @db.Text   // powers the Transcript panel

  // ARTICLE
  body          String?    @db.Text   // markdown/rich text

  // QUIZ
  quiz          Quiz?

  progress      LessonProgress[]

  @@unique([moduleId, sortOrder])
}

model Quiz {
  id            String     @id @default(cuid())
  lessonId      String     @unique
  lesson        Lesson     @relation(fields: [lessonId], references: [id])
  passPct       Int        @default(80)
  maxAttempts   Int?                  // null = unlimited retries
  questions     Question[]
  attempts      QuizAttempt[]
}

model Question {
  id        String   @id @default(cuid())
  quizId    String
  quiz      Quiz     @relation(fields: [quizId], references: [id])
  prompt    String
  sortOrder Int
  options   Option[]
}

model Option {
  id         String   @id @default(cuid())
  questionId String
  question   Question @relation(fields: [questionId], references: [id])
  text       String
  isCorrect  Boolean  @default(false)
  feedback   String?  // "That's right! ..." shown after selection
}
```

## 3. Users, access & progress

```prisma
model User {
  id          String   @id @default(cuid())
  email       String   @unique
  name        String?
  role        Role     @default(LEARNER)  // LEARNER | ADMIN
  enrollments Enrollment[]
  progress    LessonProgress[]
  attempts    QuizAttempt[]
  certificates Certificate[]
  payments    Payment[]
}

model Enrollment {
  id          String   @id @default(cuid())
  userId      String
  courseId    String
  user        User     @relation(fields: [userId], references: [id])
  course      Course   @relation(fields: [courseId], references: [id])
  source      EnrollSource // PURCHASE | ADMIN_GRANT | FREE
  expiresAt   DateTime?    // null = lifetime access
  completedAt DateTime?
  createdAt   DateTime @default(now())

  @@unique([userId, courseId])
}

model LessonProgress {
  id             String   @id @default(cuid())
  userId         String
  lessonId       String
  user           User     @relation(fields: [userId], references: [id])
  lesson         Lesson   @relation(fields: [lessonId], references: [id])
  status         ProgressStatus @default(NOT_STARTED) // NOT_STARTED | IN_PROGRESS | COMPLETED
  resumePosition Int      @default(0)   // seconds — "resume where you left off"
  completedAt    DateTime?
  updatedAt      DateTime @updatedAt

  @@unique([userId, lessonId])
}

model QuizAttempt {
  id        String   @id @default(cuid())
  userId    String
  quizId    String
  user      User     @relation(fields: [userId], references: [id])
  quiz      Quiz     @relation(fields: [quizId], references: [id])
  scorePct  Int
  passed    Boolean
  answers   Json     // [{questionId, optionId}]
  createdAt DateTime @default(now())
}

model Certificate {
  id           String   @id @default(cuid())
  userId       String
  courseId     String
  user         User     @relation(fields: [userId], references: [id])
  serial       String   @unique   // printed on the PDF, publicly verifiable
  issuedAt     DateTime @default(now())

  @@unique([userId, courseId])
}

model Payment {
  id                String   @id @default(cuid())
  userId            String
  courseId          String
  user              User     @relation(fields: [userId], references: [id])
  razorpayOrderId   String   @unique
  razorpayPaymentId String?
  amountInr         Int      // paise
  status            PaymentStatus // CREATED | PAID | FAILED | REFUNDED
  invoiceNumber     String?  // GST invoice
  createdAt         DateTime @default(now())
}
```

**Key rules enforced in application code:**

- **Access check** — every player route verifies an active `Enrollment` (or `isFreePreview`) server-side before returning lesson data or a signed Mux playback token.
- **Sequential gating** — lesson N is locked until lesson N−1's `LessonProgress.status = COMPLETED`. A video counts as complete at ~95% watched; a quiz when `passed = true`.
- **Course completion** — when the last required lesson completes, set `Enrollment.completedAt` and generate the `Certificate`.
- **Payments are webhook-driven** — the enrollment is created only by the Razorpay `payment.captured` webhook (signature-verified), never by the client redirect. The redirect page just polls for the enrollment.

## 4. Video pipeline (Mux)

1. Admin uploads a file (your `.mov` recordings work as-is) via a Mux **direct upload URL** — the file goes browser → Mux, never through your server.
2. Mux transcodes to HLS, generates a thumbnail, and (optionally) auto-generates captions; a webhook (`video.asset.ready`) writes `muxAssetId` / `muxPlaybackId` / `durationSec` onto the Lesson.
3. Learner playback uses **signed playback tokens** (short-lived JWTs) so URLs can't be shared or hotlinked.
4. The player (mux-player React component) reports time updates; the app throttles writes to `LessonProgress.resumePosition` every ~10s.

Cost note: Mux is pay-as-you-go (~$0 to start). Alternative: Cloudflare Stream ($5/1000 min stored) if cost-predictability matters more than DX.

## 5. Route map

| Route | Purpose |
|---|---|
| `/` , `/courses`, `/courses/[slug]` | Marketing, catalog, sales page with free-preview lessons |
| `/checkout/[courseId]` | Razorpay checkout |
| `/learn/[courseSlug]` | Course home: module list + overall progress |
| `/learn/[courseSlug]/[lessonId]` | **The player** — video/article/quiz, transcript panel, prev/next with gating |
| `/dashboard` | Learner's enrolled courses, resume buttons, certificates |
| `/admin/courses/...` | Course builder: modules, lessons, uploads, quiz editor |
| `/admin/learners` | Enrollment management, completion reports |
| `/api/webhooks/razorpay` | Payment captured → create Enrollment + invoice |
| `/api/webhooks/mux` | Asset ready → update Lesson |
| `/verify/[serial]` | Public certificate verification page |

Auth: Auth.js (NextAuth v5) with email magic-link + Google. Role checks in middleware for `/admin`.

## 6. Build order

**Phase 1 — the player works end-to-end (build this first)**
Schema + seed data → auth → course catalog → player with Mux video, transcript panel, prev/next gating → progress tracking with resume.

**Phase 2 — money**
Razorpay checkout + webhook → enrollments → GST invoice email → learner dashboard.

**Phase 3 — assessments & certificates**
Quiz engine with instant feedback and retries → completion logic → PDF certificate + verification page.

**Phase 4 — admin**
Course builder UI, direct-to-Mux uploads, learner reports. (Until this exists, you can seed courses via scripts — don't block launch on admin UI.)

**Deferred until a company asks for it (B2B fork):** organizations, seat licenses, org-admin dashboards, SSO, SCORM import. The schema above adds these cleanly later via an `Organization` table hanging off `Enrollment.source`.

## 7. Decisions already made (and why)

- **One-time purchase per course, not subscription**, to start — simpler Razorpay integration, no dunning/renewal handling; add subscriptions later if catalog grows.
- **No SCORM/xAPI** — that's for importing third-party LMS packages; you're authoring your own content, so a native model is simpler and better.
- **Postgres over a headless CMS** — quizzes, gating, and progress are relational; a CMS would fight you.
- **Transcripts as plain text per lesson** (v1), timed-caption sync via Mux's caption track. Clickable synced transcript (jump-to-time) is a v2 nicety using WebVTT cues.
