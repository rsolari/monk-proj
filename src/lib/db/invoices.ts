import { SupabaseClient } from "@supabase/supabase-js";
import {
  Invoice,
  InvoiceWithRelations,
  InvoiceWithCustomer,
} from "./types";

export async function listInvoices(
  supabase: SupabaseClient,
  merchantId: string,
): Promise<InvoiceWithCustomer[]> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, customers(name)")
    .eq("merchant_id", merchantId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as InvoiceWithCustomer[];
}

export async function getInvoice(
  supabase: SupabaseClient,
  id: string,
): Promise<InvoiceWithRelations | null> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, invoice_line_items(*), payments(*)")
    .eq("id", id)
    .single();

  if (error) return null;
  return data as InvoiceWithRelations;
}

export async function getInvoiceByPublicId(
  supabase: SupabaseClient,
  publicId: string,
): Promise<(InvoiceWithRelations & { merchants: { name: string } | null }) | null> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*, invoice_line_items(*), payments(*), merchants(name)")
    .eq("public_id", publicId)
    .single();

  if (error) return null;
  return data as InvoiceWithRelations & {
    merchants: { name: string } | null;
  };
}

export async function createInvoice(
  supabase: SupabaseClient,
  invoiceData: {
    merchant_id: string;
    customer_id: string;
    currency?: string;
    due_date?: string | null;
  },
  lineItems: Array<{
    description: string;
    quantity: number;
    unit_price: number;
  }>,
): Promise<Invoice> {
  const items = lineItems.map((item, i) => ({
    ...item,
    amount: item.quantity * item.unit_price,
    sort_order: i,
  }));

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .insert({
      merchant_id: invoiceData.merchant_id,
      customer_id: invoiceData.customer_id,
      currency: invoiceData.currency ?? "usd",
      due_date: invoiceData.due_date || null,
      subtotal,
      amount_due: subtotal,
    })
    .select()
    .single();

  if (invoiceError) throw invoiceError;

  const typedInvoice = invoice as Invoice;

  if (items.length > 0) {
    const { error: itemsError } = await supabase
      .from("invoice_line_items")
      .insert(
        items.map((item) => ({
          invoice_id: typedInvoice.id,
          ...item,
        })),
      );

    if (itemsError) throw itemsError;
  }

  return typedInvoice;
}

export async function sendInvoice(
  supabase: SupabaseClient,
  id: string,
): Promise<Invoice> {
  const { data: invoice, error: fetchError } = await supabase
    .from("invoices")
    .select("*, customers(name, email)")
    .eq("id", id)
    .single();

  if (fetchError) throw fetchError;

  const customer = (invoice as Record<string, unknown>).customers as {
    name: string;
    email: string;
  };

  const { data: updated, error: updateError } = await supabase
    .from("invoices")
    .update({
      status: "open",
      delivery_status: "sent",
      customer_name: customer.name,
      customer_email: customer.email,
      issued_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (updateError) throw updateError;
  return updated as Invoice;
}

export async function voidInvoice(
  supabase: SupabaseClient,
  id: string,
): Promise<Invoice> {
  const { data, error } = await supabase
    .from("invoices")
    .update({ status: "void" })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as Invoice;
}

export async function recalculateAmountDue(
  supabase: SupabaseClient,
  invoiceId: string,
): Promise<Invoice> {
  const { data: payments, error: paymentsError } = await supabase
    .from("payments")
    .select("amount")
    .eq("invoice_id", invoiceId)
    .eq("status", "succeeded");

  if (paymentsError) throw paymentsError;

  const totalPaid = (payments ?? []).reduce(
    (sum: number, p: { amount: number }) => sum + p.amount,
    0,
  );

  const { data: invoice, error: fetchError } = await supabase
    .from("invoices")
    .select("subtotal")
    .eq("id", invoiceId)
    .single();

  if (fetchError) throw fetchError;

  const subtotal = (invoice as { subtotal: number }).subtotal;
  const amountDue = Math.max(0, subtotal - totalPaid);
  const newStatus = amountDue === 0 ? "paid" : undefined;

  const updateData: Record<string, unknown> = { amount_due: amountDue };
  if (newStatus) {
    updateData.status = newStatus;
    updateData.paid_at = new Date().toISOString();
  }

  const { data: updated, error: updateError } = await supabase
    .from("invoices")
    .update(updateData)
    .eq("id", invoiceId)
    .select()
    .single();

  if (updateError) throw updateError;
  return updated as Invoice;
}
