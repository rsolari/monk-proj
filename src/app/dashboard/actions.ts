"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createOpenInvoice } from "@/lib/billing/repository";
import type { CreateInvoiceLineItem } from "@/lib/billing/types";
import { parseMoneyToCents } from "@/lib/billing/money";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function createInvoiceAction(formData: FormData) {
  await requireUser();

  try {
    createOpenInvoice({
      customerName: requireString(formData, "customerName", "Enter a customer name."),
      customerEmail: requireEmail(formData),
      dueDate: requireDate(formData),
      lineItems: parseLineItems(formData),
    });
  } catch (error) {
    redirectWithError(error instanceof Error ? error.message : "Invoice failed.");
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

async function requireUser() {
  if (!isSupabaseConfigured()) {
    redirect("/auth");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }
}

function requireString(formData: FormData, key: string, message: string) {
  const value = formData.get(key);
  const text = typeof value === "string" ? value.trim() : "";

  if (!text) {
    throw new Error(message);
  }

  return text;
}

function requireEmail(formData: FormData) {
  const email = requireString(formData, "customerEmail", "Enter a customer email.");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid customer email.");
  }

  return email;
}

function requireDate(formData: FormData) {
  const dueDate = requireString(formData, "dueDate", "Enter a due date.");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    throw new Error("Enter a valid due date.");
  }

  return dueDate;
}

function parseLineItems(formData: FormData) {
  const descriptions = formData.getAll("lineDescription");
  const quantities = formData.getAll("lineQuantity");
  const unitAmounts = formData.getAll("lineUnitAmount");
  const rowCount = Math.max(
    descriptions.length,
    quantities.length,
    unitAmounts.length,
  );
  const lineItems: CreateInvoiceLineItem[] = [];

  for (let index = 0; index < rowCount; index += 1) {
    const description = getOptionalString(descriptions[index]);
    const quantityText = getOptionalString(quantities[index]);
    const unitAmountText = getOptionalString(unitAmounts[index]);

    if (!description && !quantityText && !unitAmountText) {
      continue;
    }

    if (!description) {
      throw new Error("Every line item needs a description.");
    }

    const quantity = Number(quantityText);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Line item quantities must be whole numbers above zero.");
    }

    lineItems.push({
      description,
      quantity,
      unitAmount: parseMoneyToCents(unitAmountText),
    });
  }

  if (lineItems.length === 0) {
    throw new Error("Add at least one line item.");
  }

  return lineItems;
}

function getOptionalString(value: FormDataEntryValue | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function redirectWithError(message: string): never {
  redirect(`/dashboard?error=${encodeURIComponent(message)}`);
}
