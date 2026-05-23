"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { recordFullPayment } from "@/lib/billing/repository";

export async function payInvoiceAction(publicId: string, formData: FormData) {
  void formData;

  try {
    recordFullPayment(publicId);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Payment could not be recorded.";
    redirect(`/invoices/${publicId}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/dashboard");
  revalidatePath(`/invoices/${publicId}`);
  redirect(`/invoices/${publicId}`);
}
