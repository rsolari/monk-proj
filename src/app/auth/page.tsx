import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn, signUp } from "./actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  error?: string;
  message?: string;
}>;

export default async function AuthPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const configured = isSupabaseConfigured();
  const params = await searchParams;

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect("/dashboard");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10">
      <Link href="/" className="text-sm font-medium text-slate-600">
        Amarillo
      </Link>

      <section className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1fr_400px]">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-teal-700">
            Supabase Auth
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Sign in or create an account.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            This starter uses Supabase SSR session cookies, server actions, and
            route handlers with the Next.js App Router.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          {!configured ? (
            <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Add Supabase values to .env.local before using auth.
            </p>
          ) : null}
          {params.error ? (
            <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {params.error}
            </p>
          ) : null}
          {params.message ? (
            <p className="mb-4 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-800">
              {params.message}
            </p>
          ) : null}

          <form action={signIn} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Password
              <input
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                className="mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                formAction={signIn}
                disabled={!configured}
                className="h-11 rounded-md bg-slate-950 px-4 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Sign in
              </button>
              <button
                formAction={signUp}
                disabled={!configured}
                className="h-11 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
              >
                Sign up
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
