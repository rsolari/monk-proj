import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const configured = isSupabaseConfigured();
  const user = configured
    ? await (await createClient()).auth.getUser().then(({ data }) => data.user)
    : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10">
      <nav className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">Amarillo</p>
        <Link
          href={user ? "/dashboard" : "/auth"}
          className="h-10 rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          {user ? "Dashboard" : "Sign in"}
        </Link>
      </nav>

      <section className="flex flex-1 items-center py-16">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-teal-700">
            Next.js + Supabase
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
            A clean starter with server-side auth wired in.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            The app includes Supabase SSR clients, middleware session refresh,
            auth callback handling, email/password forms, and a protected
            dashboard route.
          </p>
        </div>
      </section>
    </main>
  );
}
