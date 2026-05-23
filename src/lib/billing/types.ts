export type InvoiceStatus =
  | "draft"
  | "open"
  | "paid"
  | "void"
  | "uncollectible";

export type DeliveryStatus = "unsent" | "sent" | "viewed" | "bounced";

export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export type Merchant = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type Customer = {
  id: string;
  merchantId: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};

export type Invoice = {
  id: string;
  merchantId: string;
  customerId: string;
  number: string;
  publicId: string;
  status: InvoiceStatus;
  deliveryStatus: DeliveryStatus;
  invoiceDate: string;
  dueDate: string;
  sentAt: string | null;
  viewedAt: string | null;
  paidAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  supersededByInvoiceId: string | null;
  customerName: string;
  customerEmail: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  amountDue: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type InvoiceLineItem = {
  id: string;
  merchantId: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
  currency: string;
  sortOrder: number;
  taxCode: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Payment = {
  id: string;
  merchantId: string;
  customerId: string;
  invoiceId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paidAt: string | null;
  externalProvider: string | null;
  externalPaymentId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InvoiceListItem = Pick<
  Invoice,
  | "id"
  | "number"
  | "publicId"
  | "status"
  | "invoiceDate"
  | "dueDate"
  | "customerName"
  | "customerEmail"
  | "totalAmount"
  | "amountPaid"
  | "amountDue"
  | "currency"
  | "createdAt"
>;

export type InvoiceDetail = {
  merchant: Merchant;
  customer: Customer;
  invoice: Invoice;
  lineItems: InvoiceLineItem[];
  payments: Payment[];
};

export type CreateInvoiceLineItem = {
  description: string;
  quantity: number;
  unitAmount: number;
};

export type CreateInvoiceInput = {
  customerName: string;
  customerEmail: string;
  dueDate: string;
  lineItems: CreateInvoiceLineItem[];
  currency?: string;
};
