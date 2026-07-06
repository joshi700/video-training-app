"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <p className="mt-1 text-sm text-slate-600">
        Demo learner: learner@example.com / password123
      </p>
      <form action={action} className="mt-8 space-y-4">
        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-orange-500"
        />
        <input
          name="password"
          type="password"
          required
          placeholder="Password"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-orange-500"
        />
        {state?.error && (
          <p className="text-sm text-red-600">{state.error}</p>
        )}
        <button
          disabled={pending}
          className="w-full rounded-xl bg-slate-900 py-2.5 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        New here?{" "}
        <Link href="/register" className="font-medium text-orange-600">
          Create an account
        </Link>
      </p>
    </div>
  );
}
