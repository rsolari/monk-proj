"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Customer } from "@/lib/db/types";

type LineItemRow = {
  key: number;
  description: string;
  quantity: number;
  unit_price: number;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center rounded-md bg-teal-700 px-6 text-sm font-medium text-white transition hover:bg-teal-600 disabled:opacity-50"
    >
      {pending ? "Saving..." : "Save as Draft"}
    </button>
  );
}

let nextKey = 1;

export function InvoiceForm({
  customers,
  createAction,
}: {
  customers: Customer[];
  createAction: (formData: FormData) => Promise<void>;
}) {
  const [customerMode, setCustomerMode] = useState<string>(
    customers.length > 0 ? customers[0].id : "new",
  );
  const [lineItems, setLineItems] = useState<LineItemRow[]>([
    { key: nextKey++, description: "", quantity: 1, unit_price: 0 },
  ]);

  function addLineItem() {
    setLineItems([
      ...lineItems,
      { key: nextKey++, description: "", quantity: 1, unit_price: 0 },
    ]);
  }

  function removeLineItem(key: number) {
    if (lineItems.length <= 1) return;
    setLineItems(lineItems.filter((item) => item.key !== key));
  }

  function updateLineItem(
    key: number,
    field: keyof Omit<LineItemRow, "key">,
    value: string | number,
  ) {
    setLineItems(
      lineItems.map((item) =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  }

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unit_price * 100,
    0,
  );

  const lineItemsForSubmit = lineItems.map(({ description, quantity, unit_price }) => ({
    description,
    quantity,
    unit_price,
  }));

  return (
    <form action={createAction} className="space-y-8">
      {/* Customer selection */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Customer
        </h2>
        <select
          name="customer_id"
          value={customerMode}
          onChange={(e) => setCustomerMode(e.target.value)}
          className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.email})
            </option>
          ))}
          <option value="new">+ Add new customer</option>
        </select>

        {customerMode === "new" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              name="customer_name"
              placeholder="Customer name"
              required
              className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
            <input
              name="customer_email"
              type="email"
              placeholder="Customer email"
              required
              className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>
        )}
      </section>

      {/* Due date */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Due Date
        </h2>
        <input
          name="due_date"
          type="date"
          className="h-10 rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
        />
      </section>

      {/* Line items */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Line Items
        </h2>

        <div className="space-y-3">
          {lineItems.map((item) => (
            <div key={item.key} className="flex items-start gap-3">
              <input
                placeholder="Description"
                value={item.description}
                onChange={(e) =>
                  updateLineItem(item.key, "description", e.target.value)
                }
                required
                className="h-10 flex-1 rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <input
                type="number"
                min="1"
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) =>
                  updateLineItem(
                    item.key,
                    "quantity",
                    parseInt(e.target.value) || 1,
                  )
                }
                className="h-10 w-20 rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={item.unit_price || ""}
                  onChange={(e) =>
                    updateLineItem(
                      item.key,
                      "unit_price",
                      parseFloat(e.target.value) || 0,
                    )
                  }
                  className="h-10 w-28 rounded-md border border-slate-300 pl-7 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
              <button
                type="button"
                onClick={() => removeLineItem(item.key)}
                disabled={lineItems.length <= 1}
                className="h-10 rounded-md px-2 text-sm text-slate-400 transition hover:text-red-600 disabled:opacity-30"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addLineItem}
          className="text-sm font-medium text-teal-700 transition hover:text-teal-600"
        >
          + Add line item
        </button>

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <p className="text-sm text-slate-600">
            Subtotal:{" "}
            <span className="font-semibold text-slate-900">
              ${(subtotal / 100).toFixed(2)}
            </span>
          </p>
        </div>
      </section>

      {/* Hidden JSON for line items */}
      <input
        type="hidden"
        name="line_items_json"
        value={JSON.stringify(lineItemsForSubmit)}
      />

      <div className="flex justify-end gap-3">
        <SubmitButton />
      </div>
    </form>
  );
}
