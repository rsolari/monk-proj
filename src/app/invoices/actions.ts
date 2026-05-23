"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createInvoice,
  sendInvoice,
  voidInvoice,
} from "@/lib/db/invoices";
import { createCustomer } from "@/lib/db/customers";
import { DEFAULT_MERCHANT_ID } from "@/lib/db/merchants";

export async function createInvoiceAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  let customerId = formData.get("customer_id") as string;

  if (customerId === "new") {
    const name = (formData.get("customer_name") as string)?.trim();
    const email = (formData.get("customer_email") as string)?.trim();
    if (!name || !email) {
      throw new Error("Customer name and email are required");
    }
    const customer = await createCustomer(supabase, {
      merchant_id: DEFAULT_MERCHANT_ID,
      name,
      email,
    });
    customerId = customer.id;
  }

  const lineItemsJson = formData.get("line_items_json") as string;
  const rawItems: Array<{
    description: string;
    quantity: number;
    unit_price: number;
  }> = JSON.parse(lineItemsJson || "[]");

  const lineItems = rawItems
    .filter((item) => item.description.trim() !== "")
    .map((item) => ({
      description: item.description.trim(),
      quantity: Math.max(1, Math.round(item.quantity)),
      unit_price: Math.round(item.unit_price * 100),
    }));

  if (lineItems.length === 0) {
    throw new Error("At least one line item is required");
  }

  const dueDateStr = formData.get("due_date") as string;

  const invoice = await createInvoice(
    supabase,
    {
      merchant_id: DEFAULT_MERCHANT_ID,
      customer_id: customerId,
      due_date: dueDateStr || null,
    },
    lineItems,
  );

  redirect(`/pay/${invoice.public_id}`);
}

export async function sendInvoiceAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const invoiceId = formData.get("invoice_id") as string;

  await sendInvoice(supabase, invoiceId);

  revalidatePath(`/invoices/${invoiceId}`);
}

export async function voidInvoiceAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const invoiceId = formData.get("invoice_id") as string;

  await voidInvoice(supabase, invoiceId);

  revalidatePath(`/invoices/${invoiceId}`);
}
