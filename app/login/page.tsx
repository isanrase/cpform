import { Suspense } from "react";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/editor";
import { Wordmark } from "@/components/brand";
import { passwordConfigured } from "@/lib/auth";
import { safeNextPath } from "@/lib/urls";

export const metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function Page({ searchParams }: { searchParams: Promise<{ error?: string; from?: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sand" />}>
      <LoginPanel searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginPanel({ searchParams }: { searchParams: Promise<{ error?: string; from?: string }> }) {
  if (!passwordConfigured()) redirect("/");
  const params = await searchParams;
  const from = safeNextPath(params.from);
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <form action={login} className="card w-full max-w-md p-6">
        <Wordmark />
        <h1 className="mt-6 font-serif text-3xl">Editor lock</h1>
        <p className="mt-2 text-sm text-muted">Enter the password from CPFORM_ADMIN_PASSWORD to open the editor and the responses.</p>
        <input type="hidden" name="from" value={from} />
        <label className="mt-5 grid gap-1 text-sm font-medium">
          Password
          <input className="field" type="password" name="password" autoComplete="current-password" required />
        </label>
        {params.error ? (
          <p className="mt-3 text-sm text-rose" role="alert">
            That password did not match.
          </p>
        ) : null}
        <button className="btn btn-primary mt-5" type="submit">
          Continue
        </button>
        <p className="mt-6 text-sm text-muted">CPForm by IRS</p>
      </form>
    </main>
  );
}
