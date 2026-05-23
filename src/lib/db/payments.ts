import { SupabaseClient } from "@supabase/supabase-js";
import { Payment } from "./types";
import { recalculateAmountDue } from "./invoices";

export async function createPayment(
  supabase: SupabaseClient,
  data: { invoice_id: string; amount: number; currency: string },
): Promise<Payment> {
  const { data: payment, error } = await supabase
    .from("payments")
    .insert({
      invoice_id: data.invoice_id,
      amount: data.amount,
      currency: data.currency,
      status: "succeeded",
      method: "stub",
    })
    .select()
    .single();

  if (error) throw error;

  await recalculateAmountDue(supabase, data.invoice_id);

  return payment as Payment;
}

export async function createPaymentForPublicInvoice(
  supabase: SupabaseClient,
  publicId: string,
): Promise<Payment> {
  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id, amount_due, currency, status")
    .eq("public_id", publicId)
    .single();

  if (invoiceError) throw invoiceError;

  const payableInvoice = invoice as {
    id: string;
    amount_due: number;
    currency: string;
    status: string;
  };

  if (payableInvoice.status !== "open" || payableInvoice.amount_due <= 0) {
    throw new Error("This invoice is not payable.");
  }

  return createPayment(supabase, {
    invoice_id: payableInvoice.id,
    amount: payableInvoice.amount_due,
    currency: payableInvoice.currency,
  });
}

export async function listPayments(
  supabase: SupabaseClient,
  invoiceId: string,
): Promise<Payment[]> {
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .eq("invoice_id", invoiceId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as Payment[];
}
