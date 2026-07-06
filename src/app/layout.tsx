import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TrainHub — Enterprise Training",
  description: "Video courses with assessments, progress tracking, and certificates.",
};

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="relative flex h-7 w-11 items-center">
        <span className="absolute left-0 h-7 w-7 rounded-full bg-red-500" />
        <span className="absolute left-4 h-7 w-7 rounded-full bg-amber-400 mix-blend-multiply" />
      </span>
      <span className="text-[15px] font-semibold leading-tight">
        TrainHub
        <span className="block text-[11px] font-normal text-slate-500">
          Enterprise Training
        </span>
      </span>
    </Link>
  );
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body className={`${geist.className} min-h-screen antialiased`}>
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Brand />
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/" className="text-slate-600 hover:text-slate-900">
                Courses
              </Link>
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="text-slate-600 hover:text-slate-900"
                  >
                    My learning
                  </Link>
                  <span className="hidden text-slate-400 sm:inline">
                    {user.name ?? user.email}
                  </span>
                  <form action={logout}>
                    <button className="rounded-full border border-slate-300 px-4 py-1.5 text-slate-700 hover:bg-slate-100">
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-slate-600 hover:text-slate-900"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-slate-900 px-4 py-1.5 text-white hover:bg-slate-700"
                  >
                    Get started
                  </Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
