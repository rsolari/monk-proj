"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPaymentForPublicInvoice } from "@/lib/db/payments";

export async function makePaymentAction(formData: FormData) {
  const publicId = readPublicId(formData);
  const supabase = createAdminClient();

  await createPaymentForPublicInvoice(supabase, publicId);

  revalidatePath(`/pay/${publicId}`);
}

function readPublicId(formData: FormData) {
  const publicId = formData.get("public_id");

  if (typeof publicId !== "string" || !/^[a-z0-9-]{8,64}$/i.test(publicId)) {
    throw new Error("Invalid invoice link.");
  }

  return publicId;
}
