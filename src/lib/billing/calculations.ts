import type { CreateInvoiceLineItem, InvoiceStatus } from "./types";

export function calculateLineItemAmount({
  quantity,
  unitAmount,
}: Pick<CreateInvoiceLineItem, "quantity" | "unitAmount">) {
  return quantity * unitAmount;
}

export function calculateInvoiceTotal(lineItems: CreateInvoiceLineItem[]) {
  return lineItems.reduce(
    (total, lineItem) => total + calculateLineItemAmount(lineItem),
    0,
  );
}

export function calculateInvoiceStatusAfterPayments(
  currentStatus: InvoiceStatus,
  totalAmount: number,
  amountPaid: number,
) {
  if (
    currentStatus === "draft" ||
    currentStatus === "void" ||
    currentStatus === "uncollectible"
  ) {
    return currentStatus;
  }

  return Math.max(totalAmount - amountPaid, 0) === 0 ? "paid" : "open";
}
