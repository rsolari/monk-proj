import Link from "next/link";
import { notFound } from "next/navigation";
import { payInvoiceAction } from "./actions";
import { formatMoney } from "@/lib/billing/money";
import { getInvoiceDetailByPublicId } from "@/lib/billing/repository";
import type { InvoiceStatus } from "@/lib/billing/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type InvoicePageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function InvoicePage({
  params,
  searchParams,
}: InvoicePageProps) {
  const [{ id: publicId }, { error }] = await Promise.all([
    params,
    searchParams,
  ]);
  const detail = getInvoiceDetailByPublicId(publicId);

  if (!detail) {
    notFound();
  }

  const { merchant, invoice, lineItems } = detail;
  const payAction = payInvoiceAction.bind(null, invoice.publicId);
  const canPay = invoice.status === "open" && invoice.amountDue > 0;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <nav className="mb-6 flex items-center justify-between">
          <Link
            className="text-sm font-semibold text-slate-700 underline-offset-4 hover:underline"
            href="/dashboard"
          >
            Merchant dashboard
          </Link>
          <StatusBadge status={invoice.status} />
        </nav>

        {error ? (
          <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error}
          </p>
        ) : null}

        <article className="rounded-md border border-slate-200 bg-white shadow-sm">
          <header className="grid gap-6 border-b border-slate-200 p-6 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
                Invoice
              </p>
              <h1
                className="mt-2 text-4xl font-semibold tracking-tight text-slate-950"
                data-testid="invoice-number"
              >
                {invoice.number}
              </h1>
              <p className="mt-3 text-sm text-slate-500">{merchant.name}</p>
            </div>
            <dl className="grid gap-3 text-sm sm:min-w-56">
              <DateItem label="Invoice date" value={invoice.invoiceDate} />
              <DateItem label="Due date" value={invoice.dueDate} />
            </dl>
          </header>

          <section className="grid gap-5 border-b border-slate-200 p-6 sm:grid-cols-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Bill to
              </h2>
              <p className="mt-2 font-semibold text-slate-950">
                {invoice.customerName}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {invoice.customerEmail}
              </p>
            </div>
            <StatusMessage
              amountDue={invoice.amountDue}
              currency={invoice.currency}
              status={invoice.status}
            />
          </section>

          <section className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Description</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">Unit</th>
                    <th className="py-3 pl-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lineItems.map((lineItem) => (
                    <tr key={lineItem.id}>
                      <td className="py-4 pr-4 font-medium text-slate-950">
                        {lineItem.description}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-600">
                        {lineItem.quantity}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-600">
                        {formatMoney(lineItem.unitAmount, lineItem.currency)}
                      </td>
                      <td className="py-4 pl-4 text-right font-medium text-slate-950">
                        {formatMoney(lineItem.amount, lineItem.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="ml-auto mt-6 grid max-w-sm gap-3 text-sm">
              <AmountItem
                label="Subtotal"
                value={formatMoney(invoice.subtotalAmount, invoice.currency)}
              />
              <AmountItem
                label="Tax"
                value={formatMoney(invoice.taxAmount, invoice.currency)}
              />
              <AmountItem
                label="Total"
                value={formatMoney(invoice.totalAmount, invoice.currency)}
                strong
              />
              <AmountItem
                label="Paid"
                value={formatMoney(invoice.amountPaid, invoice.currency)}
              />
              <AmountItem
                label="Due"
                value={formatMoney(invoice.amountDue, invoice.currency)}
                strong
                testId="invoice-amount-due"
              />
            </dl>
          </section>

          <footer className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Payments are recorded immediately for this MVP.
            </p>
            {canPay ? (
              <form action={payAction}>
                <button
                  className="rounded-md bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                  data-testid="pay-invoice-button"
                  type="submit"
                >
                  Pay {formatMoney(invoice.amountDue, invoice.currency)}
                </button>
              </form>
            ) : null}
          </footer>
        </article>
      </div>
    </main>
  );
}

function DateItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-950">{formatDate(value)}</dd>
    </div>
  );
}

function AmountItem({
  label,
  value,
  strong,
  testId,
}: {
  label: string;
  value: string;
  strong?: boolean;
  testId?: string;
}) {
  return (
    <div
      className={`flex justify-between gap-4 ${
        strong ? "border-t border-slate-200 pt-3 text-base" : ""
      }`}
      data-testid={testId}
    >
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-950">{value}</dd>
    </div>
  );
}

function StatusMessage({
  amountDue,
  currency,
  status,
}: {
  amountDue: number;
  currency: string;
  status: InvoiceStatus;
}) {
  if (status === "paid") {
    return (
      <div className="rounded-md border border-green-200 bg-green-50 p-4">
        <h2 className="text-sm font-semibold text-green-900">Paid in full</h2>
        <p className="mt-1 text-sm text-green-800">
          The balance for this invoice is zero.
        </p>
      </div>
    );
  }

  if (status === "void") {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4">
        <h2 className="text-sm font-semibold text-red-900">Void invoice</h2>
        <p className="mt-1 text-sm text-red-800">
          This invoice is no longer payable.
        </p>
      </div>
    );
  }

  if (status === "uncollectible") {
    return (
      <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
        <h2 className="text-sm font-semibold text-slate-900">Written off</h2>
        <p className="mt-1 text-sm text-slate-600">
          This invoice is not currently payable.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
      <h2 className="text-sm font-semibold text-amber-900">Payment due</h2>
      <p className="mt-1 text-sm text-amber-800">
        {formatMoney(amountDue, currency)} remains open.
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: InvoiceStatus }) {
  const className =
    status === "paid"
      ? "border-green-200 bg-green-50 text-green-800"
      : status === "open"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : status === "void"
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-slate-200 bg-slate-50 text-slate-700";

  return (
    <span
      className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold uppercase tracking-wide ${className}`}
      data-testid={`invoice-status-${status}`}
    >
      {status}
    </span>
  );
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
