"use client";

import { useFormStatus } from "react-dom";
import { formatCents } from "@/app/invoices/_components/format-currency";

function PayButton({ amount, currency }: { amount: number; currency: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 w-full items-center justify-center rounded-md bg-teal-700 text-base font-semibold text-white transition hover:bg-teal-600 disabled:opacity-50"
    >
      {pending ? "Processing..." : `Pay ${formatCents(amount, currency)}`}
    </button>
  );
}

export function PayForm({
  amountDue,
  currency,
  publicId,
  payAction,
}: {
  amountDue: number;
  currency: string;
  publicId: string;
  payAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={payAction}>
      <input type="hidden" name="public_id" value={publicId} />
      <PayButton amount={amountDue} currency={currency} />
    </form>
  );
}
