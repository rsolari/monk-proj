import Link from "next/link";

export function Nav() {
  return (
    <nav className="flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-lg font-semibold text-slate-900">
          Amarillo
        </Link>
        <Link
          href="/invoices"
          className="text-sm font-medium text-slate-600 hover:text-slate-900 transition"
        >
          Invoices
        </Link>
      </div>
    </nav>
  );
}
