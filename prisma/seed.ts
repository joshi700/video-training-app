import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

// Local sample videos so the player works out of the box.
// Swap these for your own files (drop them in public/videos/) or Mux playback IDs.
const SAMPLE_VIDEO_1 = "/videos/lesson-1.mp4";
const SAMPLE_VIDEO_2 = "/videos/lesson-2.mp4";

async function main() {
  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin",
      role: "ADMIN",
      passwordHash: hashPassword("password123"),
    },
  });

  const learner = await prisma.user.upsert({
    where: { email: "learner@example.com" },
    update: {},
    create: {
      email: "learner@example.com",
      name: "Demo Learner",
      passwordHash: hashPassword("password123"),
    },
  });

  const existing = await prisma.course.findUnique({
    where: { slug: "trustworthy-ai-foundations" },
  });
  if (existing) {
    console.log("Demo course already seeded, skipping.");
    return;
  }

  const course = await prisma.course.create({
    data: {
      slug: "trustworthy-ai-foundations",
      title: "Trustworthy AI Foundations",
      description:
        "Understand the principles behind responsible, trustworthy AI and how to apply them in everyday work — from data privacy to fairness and accountability.",
      priceInr: 49900,
      status: "PUBLISHED",
      modules: {
        create: [
          {
            title: "The Importance of Trustworthy AI",
            sortOrder: 1,
            lessons: {
              create: [
                {
                  title: "Why Trustworthy AI Matters",
                  type: "VIDEO",
                  sortOrder: 1,
                  isFreePreview: true,
                  videoUrl: SAMPLE_VIDEO_1,
                  transcript:
                    "Welcome to Trustworthy AI Foundations.\n\nEvery time we use data or artificial intelligence to make a decision, we are borrowing something precious from the people that data describes: their trust.\n\nIn this course we will explore what it takes to earn and keep that trust — not as a compliance exercise, but as a core part of how great products are built.\n\nBy the end of this module you will be able to explain why trustworthy AI matters to customers, to regulators, and to the long-term health of the business itself.",
                },
                {
                  title: "The Six Principles of Trustworthy AI",
                  type: "ARTICLE",
                  sortOrder: 2,
                  body: [
                    "Trustworthy AI rests on six principles. Each one answers a question a customer might reasonably ask about how we use their data.",
                    "",
                    "## Security and privacy",
                    "Advance and uphold best-in-class security and privacy practices. Data should be protected at rest and in transit, and collected only when there is a clear purpose.",
                    "",
                    "## Transparency",
                    "Clearly and simply explain how we collect, use and share data, and how the technologies we use deliver the outcomes we intend.",
                    "",
                    "## Accountability",
                    "Put robust governance in place so there is proper oversight of how data and AI are used — and a named owner when something goes wrong.",
                    "",
                    "## Fairness",
                    "Proactively identify and mitigate bias in data and models, so outcomes do not systematically disadvantage any group.",
                    "",
                    "## Inclusion",
                    "Ensure the benefits of data and technology reach everyone, including communities historically left out.",
                    "",
                    "## Innovation",
                    "Use data and technology to create genuine value for the people the data comes from — trust is earned by delivering, not just by protecting.",
                  ].join("\n"),
                },
                {
                  title: "Knowledge Check",
                  type: "QUIZ",
                  sortOrder: 3,
                  quiz: {
                    create: {
                      passPct: 60,
                      questions: {
                        create: [
                          {
                            prompt:
                              "At their core, what are data & technology principles about?",
                            sortOrder: 1,
                            options: {
                              create: [
                                { text: "Good PR" },
                                { text: "Checking a compliance box" },
                                { text: "Avoiding lawsuits" },
                                {
                                  text: "Earning and keeping the trust of customers and end consumers",
                                  isCorrect: true,
                                  feedback:
                                    "That's right! You selected the correct response.",
                                },
                              ],
                            },
                          },
                          {
                            prompt:
                              "Which principle asks us to clearly explain how data is collected, used and shared?",
                            sortOrder: 2,
                            options: {
                              create: [
                                {
                                  text: "Transparency",
                                  isCorrect: true,
                                  feedback:
                                    "Correct — transparency is about clear, simple explanations of how data and AI are used.",
                                },
                                { text: "Innovation" },
                                { text: "Security and privacy" },
                                { text: "Fairness" },
                              ],
                            },
                          },
                          {
                            prompt:
                              "Proactively identifying and mitigating bias in models falls under which principle?",
                            sortOrder: 3,
                            options: {
                              create: [
                                { text: "Accountability" },
                                {
                                  text: "Fairness",
                                  isCorrect: true,
                                  feedback:
                                    "Correct — fairness means outcomes should not systematically disadvantage any group.",
                                },
                                { text: "Inclusion" },
                                { text: "Transparency" },
                              ],
                            },
                          },
                        ],
                      },
                    },
                  },
                },
              ],
            },
          },
          {
            title: "Applying AI Governance at Work",
            sortOrder: 2,
            lessons: {
              create: [
                {
                  title: "Governance in Practice",
                  type: "VIDEO",
                  sortOrder: 1,
                  videoUrl: SAMPLE_VIDEO_2,
                  transcript:
                    "Principles only matter when they change day-to-day decisions.\n\nIn this lesson we look at what AI governance looks like in practice: review boards for new AI use cases, model documentation, human oversight for consequential decisions, and clear escalation paths when a system behaves unexpectedly.\n\nAsk yourself: for each AI system your team touches, do you know who owns it, what data it uses, and how a customer would appeal a decision it makes?",
                },
                {
                  title: "Final Assessment",
                  type: "QUIZ",
                  sortOrder: 2,
                  quiz: {
                    create: {
                      passPct: 100,
                      questions: {
                        create: [
                          {
                            prompt:
                              "A new AI use case is proposed on your team. What should happen first?",
                            sortOrder: 1,
                            options: {
                              create: [
                                {
                                  text: "It goes through the governance review process before build starts",
                                  isCorrect: true,
                                  feedback:
                                    "Correct — governance works best before a system is built, not after.",
                                },
                                { text: "Ship it, then document it later" },
                                {
                                  text: "Only legal needs to know about it",
                                },
                              ],
                            },
                          },
                          {
                            prompt:
                              "Who should be able to explain what data an AI system uses and who owns it?",
                            sortOrder: 2,
                            options: {
                              create: [
                                { text: "Only the data science team" },
                                {
                                  text: "Anyone whose team operates or depends on the system",
                                  isCorrect: true,
                                  feedback:
                                    "Correct — shared understanding is what makes accountability real.",
                                },
                                { text: "Nobody — it's confidential" },
                              ],
                            },
                          },
                        ],
                      },
                    },
                  },
                },
              ],
            },
          },
        ],
      },
    },
  });

  await prisma.enrollment.create({
    data: { userId: learner.id, courseId: course.id, source: "ADMIN_GRANT" },
  });

  console.log("Seeded demo course, admin@example.com and learner@example.com (password123).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
