import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInvoiceByPublicId } from "@/lib/db/invoices";
import { InvoiceStatusBadge } from "@/app/invoices/_components/invoice-status-badge";
import { LineItemsTable } from "@/app/invoices/_components/line-items-table";
import { formatCents } from "@/app/invoices/_components/format-currency";
import { makePaymentAction } from "../actions";
import { PayForm } from "./_components/pay-form";

export const dynamic = "force-dynamic";

export default async function PayInvoicePage({
  params,
}: {
  params: Promise<{ public_id: string }>;
}) {
  const { public_id } = await params;
  const supabase = createAdminClient();
  const invoice = await getInvoiceByPublicId(supabase, public_id);

  if (!invoice) notFound();

  const merchantName = invoice.merchants?.name ?? "Unknown";
  const succeededPayments = invoice.payments.filter(
    (p) => p.status === "succeeded",
  );
  const totalPaid = succeededPayments.reduce((sum, p) => sum + p.amount, 0);
  const canPay = invoice.status === "open" && invoice.amount_due > 0;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <nav>
        <Link href="/" className="text-lg font-semibold text-slate-900">
          Amarillo
        </Link>
      </nav>

      <div className="mt-10 rounded-lg border border-slate-200 p-8">
        {/* Header */}
        <div className="text-center">
          <p className="text-sm text-slate-500">Invoice from</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {merchantName}
          </p>
          <div className="mt-2">
            <InvoiceStatusBadge status={invoice.status} />
          </div>
        </div>

        {/* Paid banner */}
        {invoice.status === "paid" && (
          <div className="mt-6 rounded-md bg-emerald-50 p-4 text-center">
            <p className="text-sm font-medium text-emerald-800">
              This invoice has been paid in full.
            </p>
          </div>
        )}

        {/* Void banner */}
        {invoice.status === "void" && (
          <div className="mt-6 rounded-md bg-red-50 p-4 text-center">
            <p className="text-sm font-medium text-red-800">
              This invoice has been voided and is no longer payable.
            </p>
          </div>
        )}

        {/* Invoice details */}
        <dl className="mt-8 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-slate-500">Invoice ID</dt>
            <dd className="mt-0.5 font-mono text-slate-900">
              {invoice.public_id}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Billed To</dt>
            <dd className="mt-0.5 text-slate-900">
              {invoice.customer_name}
            </dd>
            {invoice.customer_email && (
              <dd className="text-slate-500">{invoice.customer_email}</dd>
            )}
          </div>
          {invoice.due_date && (
            <div>
              <dt className="text-slate-500">Due Date</dt>
              <dd className="mt-0.5 text-slate-900">
                {new Date(invoice.due_date).toLocaleDateString()}
              </dd>
            </div>
          )}
          {invoice.issued_at && (
            <div>
              <dt className="text-slate-500">Issued</dt>
              <dd className="mt-0.5 text-slate-900">
                {new Date(invoice.issued_at).toLocaleDateString()}
              </dd>
            </div>
          )}
        </dl>

        {/* Line Items */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <LineItemsTable
            lineItems={invoice.invoice_line_items}
            currency={invoice.currency}
          />
        </div>

        {/* Amount summary */}
        <div className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-sm">
          {totalPaid > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Payments Made</span>
              <span className="font-medium text-emerald-700">
                -{formatCents(totalPaid, invoice.currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-lg">
            <span className="font-semibold text-slate-900">Amount Due</span>
            <span className="font-bold text-slate-900">
              {formatCents(invoice.amount_due, invoice.currency)}
            </span>
          </div>
        </div>

        {/* Pay button */}
        {canPay && (
          <div className="mt-8">
            <PayForm
              amountDue={invoice.amount_due}
              currency={invoice.currency}
              publicId={invoice.public_id}
              payAction={makePaymentAction}
            />
          </div>
        )}
      </div>
    </main>
  );
}
