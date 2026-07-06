# TrainHub — Training Platform (Phase 1)

A paid-course training platform with a Cornerstone-style player: video lessons with transcripts, sequential gating, inline assessments with instant feedback, resume-where-you-left-off, and certificates on completion.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full design, data model, and phased build plan.

## Run it

```bash
npm install
npx prisma db push     # creates prisma/dev.db (SQLite)
npx prisma db seed     # demo course + users
npm run dev            # http://localhost:3000
```

**Demo accounts** (password `password123`):

- `learner@example.com` — enrolled in the demo course
- `admin@example.com` — admin role (admin UI lands in Phase 4)

## What's implemented (Phase 1)

- Email/password auth with DB-backed sessions
- Catalog → course detail → enroll (free demo enrollment; Razorpay replaces this in Phase 2)
- Course player: video / article / quiz lessons, module sidebar, transcript panel
- Sequential gating — lessons unlock in order, enforced server-side
- Video progress saved every ~8s; lesson completes at 95% watched
- Quiz engine with per-option instant feedback (answers never leave the server), pass thresholds, retries
- Course completion → certificate with a verifiable serial, shown on the dashboard

## Using your own videos

Drop files into `public/videos/` and set each lesson's `videoUrl` (e.g. `/videos/my-lesson.mp4`) — see `prisma/seed.ts`. In production, upload to Mux instead and use `muxPlaybackId` with signed playback (Phase 2/4 wiring).

## Roadmap

- **Phase 2** — Razorpay checkout, webhook-driven enrollments, GST invoices
- **Phase 3** — PDF certificates + public verification page
- **Phase 4** — Admin course builder, direct-to-Mux uploads, learner reports
