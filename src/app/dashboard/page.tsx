import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    redirect("/auth");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10">
      <nav className="flex items-center justify-between">
        <Link href="/" className="text-sm font-medium text-slate-600">
          Amarillo
        </Link>
        <form action={signOut}>
          <button className="h-10 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-900 transition hover:bg-slate-50">
            Sign out
          </button>
        </form>
      </nav>

      <section className="flex flex-1 items-center py-16">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-teal-700">
            Protected
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Dashboard
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            You are signed in as{" "}
            <span className="font-medium text-slate-950">{user.email}</span>.
          </p>
        </div>
      </section>
    </main>
  );
}
