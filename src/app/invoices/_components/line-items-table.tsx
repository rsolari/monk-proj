import { LineItem } from "@/lib/db/types";
import { formatCents } from "./format-currency";

export function LineItemsTable({
  lineItems,
  currency,
}: {
  lineItems: LineItem[];
  currency: string;
}) {
  const sorted = [...lineItems].sort((a, b) => a.sort_order - b.sort_order);
  const total = sorted.reduce((sum, item) => sum + item.amount, 0);

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
          <th className="pb-2">Description</th>
          <th className="pb-2 text-right">Qty</th>
          <th className="pb-2 text-right">Unit Price</th>
          <th className="pb-2 text-right">Amount</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {sorted.map((item) => (
          <tr key={item.id}>
            <td className="py-2.5 text-slate-900">{item.description}</td>
            <td className="py-2.5 text-right text-slate-600">
              {item.quantity}
            </td>
            <td className="py-2.5 text-right text-slate-600">
              {formatCents(item.unit_price, currency)}
            </td>
            <td className="py-2.5 text-right font-medium text-slate-900">
              {formatCents(item.amount, currency)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t border-slate-200">
          <td colSpan={3} className="pt-2.5 text-right font-medium text-slate-700">
            Subtotal
          </td>
          <td className="pt-2.5 text-right font-semibold text-slate-900">
            {formatCents(total, currency)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
