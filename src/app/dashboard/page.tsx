import Link from "next/link";
import { redirect } from "next/navigation";
import { createInvoiceAction } from "./actions";
import { formatMoney } from "@/lib/billing/money";
import {
  getDefaultMerchant,
  listInvoicesForMerchant,
} from "@/lib/billing/repository";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { InvoiceListItem, InvoiceStatus } from "@/lib/billing/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type DashboardPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

const lineItemRows = [0, 1, 2, 3];

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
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

  const [{ error }, merchant] = await Promise.all([
    searchParams,
    Promise.resolve(getDefaultMerchant()),
  ]);
  const invoices = listInvoicesForMerchant(merchant.id);
  const totalOpenAmount = invoices.reduce(
    (total, invoice) =>
      invoice.status === "open" ? total + invoice.amountDue : total,
    0,
  );
  const paidCount = invoices.filter((invoice) => invoice.status === "paid").length;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
              Merchant portal
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              {merchant.name}
            </h1>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <Metric label="Invoices" value={String(invoices.length)} />
            <Metric label="Paid" value={String(paidCount)} />
            <Metric
              label="Open due"
              value={formatMoney(totalOpenAmount)}
            />
          </div>
        </header>

        {error ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error}
          </p>
        ) : null}

        <section className="grid gap-6 lg:grid-cols-[minmax(320px,420px)_1fr]">
          <InvoiceForm />
          <InvoiceTable invoices={invoices} />
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function InvoiceForm() {
  return (
    <form
      action={createInvoiceAction}
      className="rounded-md border border-slate-200 bg-white p-5 shadow-sm"
      data-testid="invoice-create-form"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-950">
          New invoice
        </h2>
        <button
          className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          data-testid="create-invoice-button"
          type="submit"
        >
          Create open invoice
        </button>
      </div>

      <div className="mt-5 grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Customer name
          <input
            className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            data-testid="customer-name-input"
            name="customerName"
            placeholder="Acme Operations"
            required
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Customer email
          <input
            className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            data-testid="customer-email-input"
            name="customerEmail"
            placeholder="billing@example.com"
            required
            type="email"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Due date
          <input
            className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            data-testid="due-date-input"
            defaultValue={defaultDueDate()}
            name="dueDate"
            required
            type="date"
          />
        </label>
      </div>

      <div className="mt-6">
        <div className="grid grid-cols-[1fr_72px_96px] gap-2 border-b border-slate-200 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span>Description</span>
          <span>Qty</span>
          <span>Unit</span>
        </div>
        <div className="grid gap-2 pt-3">
          {lineItemRows.map((row) => (
            <div
              className="grid grid-cols-[1fr_72px_96px] gap-2"
              key={row}
            >
              <input
                aria-label={`Line ${row + 1} description`}
                className="h-10 min-w-0 rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                data-testid={`line-description-${row}`}
                name="lineDescription"
                placeholder={row === 0 ? "Consulting services" : ""}
                required={row === 0}
              />
              <input
                aria-label={`Line ${row + 1} quantity`}
                className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                data-testid={`line-quantity-${row}`}
                defaultValue={row === 0 ? "1" : ""}
                min="1"
                name="lineQuantity"
                required={row === 0}
                step="1"
                type="number"
              />
              <input
                aria-label={`Line ${row + 1} unit amount`}
                className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                data-testid={`line-unit-amount-${row}`}
                inputMode="decimal"
                name="lineUnitAmount"
                placeholder="0.00"
                required={row === 0}
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

function InvoiceTable({ invoices }: { invoices: InvoiceListItem[] }) {
  return (
    <section className="min-w-0 rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-950">Invoices</h2>
        <p className="text-sm text-slate-500">{invoices.length} total</p>
      </div>

      {invoices.length === 0 ? (
        <div className="px-5 py-12 text-sm text-slate-500">
          No invoices yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Number</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Due</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Due date</th>
                <th className="px-5 py-3">Customer link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((invoice) => (
                <tr
                  className="align-top transition hover:bg-slate-50"
                  data-testid="invoice-row"
                  key={invoice.id}
                >
                  <td className="px-5 py-4 font-semibold text-slate-950">
                    {invoice.number}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-950">
                      {invoice.customerName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {invoice.customerEmail}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-right font-medium text-slate-950">
                    {formatMoney(invoice.totalAmount, invoice.currency)}
                  </td>
                  <td className="px-5 py-4 text-right font-medium text-slate-950">
                    {formatMoney(invoice.amountDue, invoice.currency)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={invoice.status} />
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {formatDate(invoice.dueDate)}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      className="font-medium text-teal-700 underline-offset-4 hover:underline"
                      data-testid="customer-invoice-link"
                      href={`/invoices/${invoice.publicId}`}
                    >
                      /invoices/{invoice.publicId.slice(0, 8)}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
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

function defaultDueDate() {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  return date.toISOString().slice(0, 10);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
