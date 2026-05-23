import { InvoiceStatus } from "@/lib/db/types";

const styles: Record<InvoiceStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  open: "bg-teal-50 text-teal-700 border border-teal-200",
  paid: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  void: "bg-red-50 text-red-700 border border-red-200",
  uncollectible: "bg-amber-50 text-amber-700 border border-amber-200",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}
