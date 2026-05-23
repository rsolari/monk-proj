-- Helper: generate a 12-char hex public ID
create or replace function generate_public_id() returns text as $$
  select lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
$$ language sql;

-- Helper: auto-update updated_at on row change
create or replace function update_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- 1. merchants
create table merchants (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text,
  created_at timestamptz not null default now()
);

alter table merchants enable row level security;
create policy "authenticated_merchants_access" on merchants
  for all
  to authenticated
  using (true)
  with check (true);

-- 2. customers
create table customers (
  id          uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id),
  name        text not null,
  email       text not null,
  created_at  timestamptz not null default now()
);

create index customers_merchant_id on customers(merchant_id);

alter table customers enable row level security;
create policy "authenticated_customers_access" on customers
  for all
  to authenticated
  using (true)
  with check (true);

-- 3. invoices
create table invoices (
  id              uuid primary key default gen_random_uuid(),
  public_id       text not null unique default generate_public_id(),
  merchant_id     uuid not null references merchants(id),
  customer_id     uuid not null references customers(id),
  status          text not null default 'draft'
                    check (status in ('draft','open','paid','void','uncollectible')),
  delivery_status text not null default 'unsent'
                    check (delivery_status in ('unsent','sent','viewed','bounced')),
  currency        text not null default 'usd',
  subtotal        integer not null default 0,
  amount_due      integer not null default 0,
  customer_name   text,
  customer_email  text,
  issued_at       timestamptz,
  paid_at         timestamptz,
  due_date        date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index invoices_merchant_id on invoices(merchant_id);
create index invoices_customer_id on invoices(customer_id);
create index invoices_merchant_status on invoices(merchant_id, status, created_at);

create trigger invoices_updated_at
  before update on invoices
  for each row execute function update_updated_at();

alter table invoices enable row level security;
create policy "authenticated_invoices_access" on invoices
  for all
  to authenticated
  using (true)
  with check (true);

-- 4. invoice_line_items
create table invoice_line_items (
  id         uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  quantity   integer not null default 1,
  unit_price integer not null,
  amount     integer not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index line_items_invoice_id on invoice_line_items(invoice_id);

alter table invoice_line_items enable row level security;
create policy "authenticated_invoice_line_items_access" on invoice_line_items
  for all
  to authenticated
  using (true)
  with check (true);

-- 5. payments
create table payments (
  id         uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id),
  amount     integer not null,
  currency   text not null default 'usd',
  status     text not null default 'pending'
               check (status in ('pending','succeeded','failed','refunded')),
  method     text not null default 'stub',
  created_at timestamptz not null default now()
);

create index payments_invoice_id on payments(invoice_id);
create index payments_invoice_status on payments(invoice_id, status);

alter table payments enable row level security;
create policy "authenticated_payments_access" on payments
  for all
  to authenticated
  using (true)
  with check (true);
