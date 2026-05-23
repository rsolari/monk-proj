import { SupabaseClient } from "@supabase/supabase-js";
import { Customer } from "./types";

export async function listCustomers(
  supabase: SupabaseClient,
  merchantId: string,
): Promise<Customer[]> {
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("merchant_id", merchantId)
    .order("name");

  if (error) throw error;
  return data as Customer[];
}

export async function getCustomer(
  supabase: SupabaseClient,
  id: string,
): Promise<Customer | null> {
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return null;
  return data as Customer;
}

export async function createCustomer(
  supabase: SupabaseClient,
  data: { merchant_id: string; name: string; email: string },
): Promise<Customer> {
  const { data: customer, error } = await supabase
    .from("customers")
    .insert(data)
    .select()
    .single();

  if (error) throw error;
  return customer as Customer;
}
