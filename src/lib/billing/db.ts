import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const DEFAULT_MERCHANT_ID = "default-merchant";
export const DEFAULT_MERCHANT_NAME = "Nagoya Studio";

const DATABASE_PATH =
  process.env.BILLING_DATABASE_PATH ??
  join(process.cwd(), ".context", "billing.sqlite");

let database: DatabaseSync | undefined;

export function getDatabase() {
  if (!database) {
    mkdirSync(dirname(DATABASE_PATH), { recursive: true });
    database = new DatabaseSync(DATABASE_PATH);
    initializeDatabase(database);
  }

  return database;
}

export function runInTransaction<T>(callback: (db: DatabaseSync) => T) {
  const db = getDatabase();

  db.exec("BEGIN IMMEDIATE");

  try {
    const result = callback(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function initializeDatabase(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      FOREIGN KEY (merchant_id) REFERENCES merchants(id)
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      number TEXT NOT NULL,
      public_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'open', 'paid', 'void', 'uncollectible')),
      delivery_status TEXT NOT NULL CHECK (delivery_status IN ('unsent', 'sent', 'viewed', 'bounced')),
      invoice_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      sent_at TEXT,
      viewed_at TEXT,
      paid_at TEXT,
      voided_at TEXT,
      void_reason TEXT,
      superseded_by_invoice_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      subtotal_amount INTEGER NOT NULL CHECK (subtotal_amount >= 0),
      discount_amount INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
      tax_amount INTEGER NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
      total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
      amount_paid INTEGER NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
      amount_due INTEGER NOT NULL CHECK (amount_due >= 0),
      currency TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      FOREIGN KEY (merchant_id) REFERENCES merchants(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (superseded_by_invoice_id) REFERENCES invoices(id),
      UNIQUE (merchant_id, number),
      UNIQUE (public_id)
    );

    CREATE TABLE IF NOT EXISTS invoice_line_items (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      description TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_amount INTEGER NOT NULL CHECK (unit_amount >= 0),
      amount INTEGER NOT NULL CHECK (amount >= 0),
      currency TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      tax_code TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      FOREIGN KEY (merchant_id) REFERENCES merchants(id),
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK (amount > 0),
      currency TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
      paid_at TEXT,
      external_provider TEXT,
      external_payment_id TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      FOREIGN KEY (merchant_id) REFERENCES merchants(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (invoice_id) REFERENCES invoices(id)
    );

    CREATE INDEX IF NOT EXISTS idx_customers_merchant_email
      ON customers(merchant_id, email);
    CREATE INDEX IF NOT EXISTS idx_invoices_merchant_status_created
      ON invoices(merchant_id, status, created_at);
    CREATE INDEX IF NOT EXISTS idx_invoices_merchant_number
      ON invoices(merchant_id, number);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer
      ON invoices(customer_id);
    CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice
      ON invoice_line_items(invoice_id);
    CREATE INDEX IF NOT EXISTS idx_invoice_line_items_merchant_invoice
      ON invoice_line_items(merchant_id, invoice_id);
    CREATE INDEX IF NOT EXISTS idx_payments_merchant_invoice
      ON payments(merchant_id, invoice_id);
    CREATE INDEX IF NOT EXISTS idx_payments_merchant_customer
      ON payments(merchant_id, customer_id);
    CREATE INDEX IF NOT EXISTS idx_payments_invoice_status
      ON payments(invoice_id, status);
  `);

  const now = new Date().toISOString();

  db.prepare(
    `
      INSERT OR IGNORE INTO merchants (id, name, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `,
  ).run(DEFAULT_MERCHANT_ID, DEFAULT_MERCHANT_NAME, now, now);
}

export function newId() {
  return randomUUID();
}
