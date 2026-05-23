export type Merchant = {
  id: string;
  name: string;
  email: string | null;
  created_at: string;
};

export type Customer = {
  id: string;
  merchant_id: string;
  name: string;
  email: string;
  created_at: string;
};

export type InvoiceStatus =
  | "draft"
  | "open"
  | "paid"
  | "void"
  | "uncollectible";

export type DeliveryStatus = "unsent" | "sent" | "viewed" | "bounced";

export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export type Invoice = {
  id: string;
  public_id: string;
  merchant_id: string;
  customer_id: string;
  status: InvoiceStatus;
  delivery_status: DeliveryStatus;
  currency: string;
  subtotal: number;
  amount_due: number;
  customer_name: string | null;
  customer_email: string | null;
  issued_at: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type InvoiceWithRelations = Invoice & {
  invoice_line_items: LineItem[];
  payments: Payment[];
};

export type InvoiceWithCustomer = Invoice & {
  customers: { name: string } | null;
};

export type LineItem = {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
  sort_order: number;
  created_at: string;
};

export type Payment = {
  id: string;
  invoice_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string;
  created_at: string;
};
