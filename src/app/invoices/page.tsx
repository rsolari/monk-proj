import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listInvoices } from "@/lib/db/invoices";
import { DEFAULT_MERCHANT_ID } from "@/lib/db/merchants";
import { Nav } from "./_components/nav";
import { InvoiceStatusBadge } from "./_components/invoice-status-badge";
import { formatCents } from "./_components/format-currency";

export const dynamic = "force-dynamic";

export default async function InvoicesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const invoices = await listInvoices(supabase, DEFAULT_MERCHANT_ID);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Nav />

      <div className="mt-10 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
        <Link
          href="/invoices/new"
          className="inline-flex h-10 items-center rounded-md bg-teal-700 px-4 text-sm font-medium text-white transition hover:bg-teal-600"
        >
          New Invoice
        </Link>
      </div>

      {invoices.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-slate-500">
            No invoices yet. Create your first invoice to get started.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Due</th>
                <th className="px-4 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/pay/${invoice.public_id}`}
                      className="font-medium text-slate-900 hover:text-teal-700"
                    >
                      {invoice.customer_name ??
                        invoice.customers?.name ??
                        "Unknown"}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <InvoiceStatusBadge status={invoice.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">
                    {formatCents(invoice.subtotal, invoice.currency)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {formatCents(invoice.amount_due, invoice.currency)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    {new Date(invoice.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
