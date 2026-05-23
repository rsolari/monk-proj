import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listCustomers } from "@/lib/db/customers";
import { DEFAULT_MERCHANT_ID } from "@/lib/db/merchants";
import { Nav } from "../_components/nav";
import { InvoiceForm } from "./_components/invoice-form";
import { createInvoiceAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const customers = await listCustomers(supabase, DEFAULT_MERCHANT_ID);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Nav />

      <div className="mt-10">
        <Link
          href="/invoices"
          className="text-sm text-slate-500 transition hover:text-slate-700"
        >
          &larr; Back to invoices
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          New Invoice
        </h1>
      </div>

      <div className="mt-8">
        <InvoiceForm
          customers={customers}
          createAction={createInvoiceAction}
        />
      </div>
    </main>
  );
}
