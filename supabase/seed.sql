insert into merchants (id, name, email) values
  ('00000000-0000-0000-0000-000000000001', 'Acme Corp', 'billing@acme.com');

insert into customers (id, merchant_id, name, email) values
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Jane Smith', 'jane@example.com'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Bob Johnson', 'bob@example.com');
