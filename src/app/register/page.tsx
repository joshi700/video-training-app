"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register } from "@/app/actions/auth";

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, undefined);

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <form action={action} className="mt-8 space-y-4">
        <input
          name="name"
          required
          placeholder="Full name"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-orange-500"
        />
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
          minLength={8}
          placeholder="Password (min 8 characters)"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-orange-500"
        />
        {state?.error && (
          <p className="text-sm text-red-600">{state.error}</p>
        )}
        <button
          disabled={pending}
          className="w-full rounded-xl bg-slate-900 py-2.5 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-orange-600">
          Sign in
        </Link>
      </p>
    </div>
  );
}
