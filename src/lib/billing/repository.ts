import type { DatabaseSync } from "node:sqlite";
import {
  calculateInvoiceStatusAfterPayments,
  calculateInvoiceTotal,
  calculateLineItemAmount,
} from "./calculations";
import {
  DEFAULT_MERCHANT_ID,
  getDatabase,
  newId,
  runInTransaction,
} from "./db";
import { DEFAULT_CURRENCY } from "./money";
import type {
  CreateInvoiceInput,
  Customer,
  DeliveryStatus,
  Invoice,
  InvoiceDetail,
  InvoiceLineItem,
  InvoiceListItem,
  InvoiceStatus,
  Merchant,
  Payment,
  PaymentStatus,
} from "./types";

type MerchantRow = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

type CustomerRow = {
  id: string;
  merchant_id: string;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
};

type InvoiceRow = {
  id: string;
  merchant_id: string;
  customer_id: string;
  number: string;
  public_id: string;
  status: InvoiceStatus;
  delivery_status: DeliveryStatus;
  invoice_date: string;
  due_date: string;
  sent_at: string | null;
  viewed_at: string | null;
  paid_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  superseded_by_invoice_id: string | null;
  customer_name: string;
  customer_email: string;
  subtotal_amount: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  created_at: string;
  updated_at: string;
};

type InvoiceLineItemRow = {
  id: string;
  merchant_id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_amount: number;
  amount: number;
  currency: string;
  sort_order: number;
  tax_code: string | null;
  created_at: string;
  updated_at: string;
};

type PaymentRow = {
  id: string;
  merchant_id: string;
  customer_id: string;
  invoice_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paid_at: string | null;
  external_provider: string | null;
  external_payment_id: string | null;
  created_at: string;
  updated_at: string;
};

type SumRow = {
  amount_paid: number | null;
};

export function getDefaultMerchant() {
  const merchant = getDatabase()
    .prepare(
      `
        SELECT id, name, created_at, updated_at
        FROM merchants
        WHERE id = ?
      `,
    )
    .get(DEFAULT_MERCHANT_ID) as MerchantRow | undefined;

  if (!merchant) {
    throw new Error("Default merchant is missing.");
  }

  return mapMerchant(merchant);
}

export function listInvoicesForMerchant(merchantId = DEFAULT_MERCHANT_ID) {
  const rows = getDatabase()
    .prepare(
      `
        SELECT
          id,
          number,
          public_id,
          status,
          invoice_date,
          due_date,
          customer_name,
          customer_email,
          total_amount,
          amount_paid,
          amount_due,
          currency,
          created_at
        FROM invoices
        WHERE merchant_id = ?
        ORDER BY created_at DESC, number DESC
      `,
    )
    .all(merchantId) as InvoiceListItemRow[];

  return rows.map(mapInvoiceListItem);
}

export function getInvoiceDetailByPublicId(publicId: string) {
  const db = getDatabase();
  return getInvoiceDetailByPublicIdWithDb(db, publicId);
}

export function createOpenInvoice(input: CreateInvoiceInput) {
  const currency = (input.currency ?? DEFAULT_CURRENCY).toUpperCase();
  const sanitizedLines = input.lineItems.map((lineItem) => ({
    ...lineItem,
    amount: calculateLineItemAmount(lineItem),
  }));
  const subtotalAmount = calculateInvoiceTotal(input.lineItems);

  if (subtotalAmount <= 0) {
    throw new Error("Add at least one billable line item.");
  }

  return runInTransaction((db) => {
    const now = new Date().toISOString();
    const merchantId = DEFAULT_MERCHANT_ID;
    const customer = getOrCreateCustomer(db, {
      merchantId,
      name: input.customerName,
      email: input.customerEmail,
      now,
    });
    const invoiceId = newId();
    const publicId = newId();
    const invoiceNumber = generateInvoiceNumber(db, merchantId);
    const invoiceDate = todayDate();

    db.prepare(
      `
        INSERT INTO invoices (
          id,
          merchant_id,
          customer_id,
          number,
          public_id,
          status,
          delivery_status,
          invoice_date,
          due_date,
          sent_at,
          customer_name,
          customer_email,
          subtotal_amount,
          discount_amount,
          tax_amount,
          total_amount,
          amount_paid,
          amount_due,
          currency,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      invoiceId,
      merchantId,
      customer.id,
      invoiceNumber,
      publicId,
      "open",
      "sent",
      invoiceDate,
      input.dueDate,
      now,
      input.customerName,
      input.customerEmail,
      subtotalAmount,
      0,
      0,
      subtotalAmount,
      0,
      subtotalAmount,
      currency,
      now,
      now,
    );

    const lineItemInsert = db.prepare(
      `
        INSERT INTO invoice_line_items (
          id,
          merchant_id,
          invoice_id,
          description,
          quantity,
          unit_amount,
          amount,
          currency,
          sort_order,
          tax_code,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    );

    sanitizedLines.forEach((lineItem, index) => {
      lineItemInsert.run(
        newId(),
        merchantId,
        invoiceId,
        lineItem.description,
        lineItem.quantity,
        lineItem.unitAmount,
        lineItem.amount,
        currency,
        index,
        null,
        now,
        now,
      );
    });

    const detail = getInvoiceDetailByPublicIdWithDb(db, publicId);

    if (!detail) {
      throw new Error("Invoice was created but could not be loaded.");
    }

    return detail;
  });
}

export function recordFullPayment(publicId: string) {
  return runInTransaction((db) => {
    const invoice = getInvoiceRowByPublicId(db, publicId);

    if (!invoice) {
      throw new Error("Invoice not found.");
    }

    if (invoice.status !== "open" || invoice.amount_due <= 0) {
      throw new Error("This invoice is not payable.");
    }

    const now = new Date().toISOString();

    db.prepare(
      `
        INSERT INTO payments (
          id,
          merchant_id,
          customer_id,
          invoice_id,
          amount,
          currency,
          status,
          paid_at,
          external_provider,
          external_payment_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      newId(),
      invoice.merchant_id,
      invoice.customer_id,
      invoice.id,
      invoice.amount_due,
      invoice.currency,
      "succeeded",
      now,
      "stub",
      null,
      now,
      now,
    );

    refreshInvoicePaymentState(db, invoice.id, now);

    const detail = getInvoiceDetailByPublicIdWithDb(db, publicId);

    if (!detail) {
      throw new Error("Payment succeeded but invoice could not be loaded.");
    }

    return detail;
  });
}

function getOrCreateCustomer(
  db: DatabaseSync,
  input: {
    merchantId: string;
    name: string;
    email: string;
    now: string;
  },
) {
  const existing = db
    .prepare(
      `
        SELECT id, merchant_id, name, email, created_at, updated_at
        FROM customers
        WHERE merchant_id = ? AND lower(email) = lower(?)
        ORDER BY created_at ASC
        LIMIT 1
      `,
    )
    .get(input.merchantId, input.email) as CustomerRow | undefined;

  if (existing) {
    db.prepare(
      `
        UPDATE customers
        SET name = ?, email = ?, updated_at = ?
        WHERE id = ?
      `,
    ).run(input.name, input.email, input.now, existing.id);

    return {
      ...mapCustomer(existing),
      name: input.name,
      email: input.email,
      updatedAt: input.now,
    };
  }

  const customerId = newId();

  db.prepare(
    `
      INSERT INTO customers (id, merchant_id, name, email, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
  ).run(
    customerId,
    input.merchantId,
    input.name,
    input.email,
    input.now,
    input.now,
  );

  return {
    id: customerId,
    merchantId: input.merchantId,
    name: input.name,
    email: input.email,
    createdAt: input.now,
    updatedAt: input.now,
  };
}

function generateInvoiceNumber(db: DatabaseSync, merchantId: string) {
  const rows = db
    .prepare(
      `
        SELECT number
        FROM invoices
        WHERE merchant_id = ?
      `,
    )
    .all(merchantId) as { number: string }[];

  const largestInvoiceNumber = rows.reduce((largest, row) => {
    const match = /^INV-(\d+)$/.exec(row.number);
    return match ? Math.max(largest, Number(match[1])) : largest;
  }, 0);

  return `INV-${String(largestInvoiceNumber + 1).padStart(3, "0")}`;
}

function refreshInvoicePaymentState(
  db: DatabaseSync,
  invoiceId: string,
  updatedAt: string,
) {
  const invoice = getInvoiceRowById(db, invoiceId);

  if (!invoice) {
    throw new Error("Invoice not found.");
  }

  const { amount_paid: amountPaid } = db
    .prepare(
      `
        SELECT coalesce(sum(amount), 0) AS amount_paid
        FROM payments
        WHERE invoice_id = ? AND status = 'succeeded'
      `,
    )
    .get(invoiceId) as SumRow;
  const paidAmount = amountPaid ?? 0;
  const amountDue = Math.max(invoice.total_amount - paidAmount, 0);
  const status = calculateInvoiceStatusAfterPayments(
    invoice.status,
    invoice.total_amount,
    paidAmount,
  );
  const paidAt = status === "paid" ? updatedAt : invoice.paid_at;

  db.prepare(
    `
      UPDATE invoices
      SET amount_paid = ?,
          amount_due = ?,
          status = ?,
          paid_at = ?,
          updated_at = ?
      WHERE id = ?
    `,
  ).run(paidAmount, amountDue, status, paidAt, updatedAt, invoiceId);
}

function getInvoiceDetailByPublicIdWithDb(
  db: DatabaseSync,
  publicId: string,
): InvoiceDetail | null {
  const invoice = getInvoiceRowByPublicId(db, publicId);

  if (!invoice) {
    return null;
  }

  const merchant = db
    .prepare(
      `
        SELECT id, name, created_at, updated_at
        FROM merchants
        WHERE id = ?
      `,
    )
    .get(invoice.merchant_id) as MerchantRow | undefined;
  const customer = db
    .prepare(
      `
        SELECT id, merchant_id, name, email, created_at, updated_at
        FROM customers
        WHERE id = ?
      `,
    )
    .get(invoice.customer_id) as CustomerRow | undefined;

  if (!merchant || !customer) {
    throw new Error("Invoice relationships are invalid.");
  }

  const lineItems = db
    .prepare(
      `
        SELECT
          id,
          merchant_id,
          invoice_id,
          description,
          quantity,
          unit_amount,
          amount,
          currency,
          sort_order,
          tax_code,
          created_at,
          updated_at
        FROM invoice_line_items
        WHERE invoice_id = ?
        ORDER BY sort_order ASC
      `,
    )
    .all(invoice.id) as InvoiceLineItemRow[];
  const payments = db
    .prepare(
      `
        SELECT
          id,
          merchant_id,
          customer_id,
          invoice_id,
          amount,
          currency,
          status,
          paid_at,
          external_provider,
          external_payment_id,
          created_at,
          updated_at
        FROM payments
        WHERE invoice_id = ?
        ORDER BY created_at ASC
      `,
    )
    .all(invoice.id) as PaymentRow[];

  return {
    merchant: mapMerchant(merchant),
    customer: mapCustomer(customer),
    invoice: mapInvoice(invoice),
    lineItems: lineItems.map(mapInvoiceLineItem),
    payments: payments.map(mapPayment),
  };
}

function getInvoiceRowByPublicId(db: DatabaseSync, publicId: string) {
  return db
    .prepare(
      `
        SELECT
          id,
          merchant_id,
          customer_id,
          number,
          public_id,
          status,
          delivery_status,
          invoice_date,
          due_date,
          sent_at,
          viewed_at,
          paid_at,
          voided_at,
          void_reason,
          superseded_by_invoice_id,
          customer_name,
          customer_email,
          subtotal_amount,
          discount_amount,
          tax_amount,
          total_amount,
          amount_paid,
          amount_due,
          currency,
          created_at,
          updated_at
        FROM invoices
        WHERE public_id = ?
      `,
    )
    .get(publicId) as InvoiceRow | undefined;
}

function getInvoiceRowById(db: DatabaseSync, invoiceId: string) {
  return db
    .prepare(
      `
        SELECT
          id,
          merchant_id,
          customer_id,
          number,
          public_id,
          status,
          delivery_status,
          invoice_date,
          due_date,
          sent_at,
          viewed_at,
          paid_at,
          voided_at,
          void_reason,
          superseded_by_invoice_id,
          customer_name,
          customer_email,
          subtotal_amount,
          discount_amount,
          tax_amount,
          total_amount,
          amount_paid,
          amount_due,
          currency,
          created_at,
          updated_at
        FROM invoices
        WHERE id = ?
      `,
    )
    .get(invoiceId) as InvoiceRow | undefined;
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function mapMerchant(row: MerchantRow): Merchant {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    customerId: row.customer_id,
    number: row.number,
    publicId: row.public_id,
    status: row.status,
    deliveryStatus: row.delivery_status,
    invoiceDate: row.invoice_date,
    dueDate: row.due_date,
    sentAt: row.sent_at,
    viewedAt: row.viewed_at,
    paidAt: row.paid_at,
    voidedAt: row.voided_at,
    voidReason: row.void_reason,
    supersededByInvoiceId: row.superseded_by_invoice_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    subtotalAmount: row.subtotal_amount,
    discountAmount: row.discount_amount,
    taxAmount: row.tax_amount,
    totalAmount: row.total_amount,
    amountPaid: row.amount_paid,
    amountDue: row.amount_due,
    currency: row.currency,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

type InvoiceListItemRow = Pick<
  InvoiceRow,
  | "id"
  | "number"
  | "public_id"
  | "status"
  | "invoice_date"
  | "due_date"
  | "customer_name"
  | "customer_email"
  | "total_amount"
  | "amount_paid"
  | "amount_due"
  | "currency"
  | "created_at"
>;

function mapInvoiceListItem(row: InvoiceListItemRow): InvoiceListItem {
  return {
    id: row.id,
    number: row.number,
    publicId: row.public_id,
    status: row.status,
    invoiceDate: row.invoice_date,
    dueDate: row.due_date,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    totalAmount: row.total_amount,
    amountPaid: row.amount_paid,
    amountDue: row.amount_due,
    currency: row.currency,
    createdAt: row.created_at,
  };
}

function mapInvoiceLineItem(row: InvoiceLineItemRow): InvoiceLineItem {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    invoiceId: row.invoice_id,
    description: row.description,
    quantity: row.quantity,
    unitAmount: row.unit_amount,
    amount: row.amount,
    currency: row.currency,
    sortOrder: row.sort_order,
    taxCode: row.tax_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    customerId: row.customer_id,
    invoiceId: row.invoice_id,
    amount: row.amount,
    currency: row.currency,
    status: row.status,
    paidAt: row.paid_at,
    externalProvider: row.external_provider,
    externalPaymentId: row.external_payment_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
