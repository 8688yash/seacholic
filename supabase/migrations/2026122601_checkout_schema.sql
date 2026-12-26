-- Safe, repeatable repair for checkout and order history.
create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text,
  user_id uuid references auth.users(id),
  email text not null,
  phone text,
  shipping_address jsonb not null default '{}',
  status text not null default 'pending_payment',
  currency text not null default 'INR',
  subtotal_paise integer not null default 0,
  discount_paise integer not null default 0,
  shipping_paise integer not null default 0,
  total_paise integer not null default 0,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  inventory_deducted_at timestamptz
);

alter table public.orders add column if not exists id uuid default gen_random_uuid();
alter table public.orders add column if not exists order_number text;
alter table public.orders add column if not exists customer_name text;
alter table public.orders add column if not exists user_id uuid references auth.users(id);
alter table public.orders add column if not exists email text;
alter table public.orders add column if not exists phone text;
alter table public.orders add column if not exists shipping_address jsonb not null default '{}';
alter table public.orders add column if not exists status text not null default 'pending_payment';
alter table public.orders add column if not exists currency text not null default 'INR';
alter table public.orders add column if not exists subtotal_paise integer not null default 0;
alter table public.orders add column if not exists discount_paise integer not null default 0;
alter table public.orders add column if not exists shipping_paise integer not null default 0;
alter table public.orders add column if not exists total_paise integer not null default 0;
alter table public.orders add column if not exists razorpay_order_id text;
alter table public.orders add column if not exists razorpay_payment_id text;
alter table public.orders add column if not exists created_at timestamptz not null default now();
alter table public.orders add column if not exists inventory_deducted_at timestamptz;

update public.orders set order_number = 'SEA-LEGACY-' || id::text where order_number is null;
update public.orders set id = gen_random_uuid() where id is null;
alter table public.orders alter column id set default gen_random_uuid();
alter table public.orders alter column id set not null;
alter table public.orders alter column order_number set not null;
create unique index if not exists orders_order_number_key on public.orders(order_number);
create unique index if not exists orders_id_key on public.orders(id);
create unique index if not exists orders_razorpay_order_id_key on public.orders(razorpay_order_id) where razorpay_order_id is not null;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_snapshot jsonb not null,
  quantity integer not null check (quantity > 0),
  unit_price_paise integer not null,
  created_at timestamptz not null default now()
);
alter table public.order_items add column if not exists id uuid default gen_random_uuid();
alter table public.order_items add column if not exists order_id uuid references public.orders(id) on delete cascade;
alter table public.order_items add column if not exists item_snapshot jsonb;
alter table public.order_items add column if not exists quantity integer not null default 1;
alter table public.order_items add column if not exists unit_price_paise integer not null default 0;
alter table public.order_items add column if not exists created_at timestamptz not null default now();

create table if not exists public.fulfilment_parts (
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('printrove','merchfactory')),
  status text not null default 'queued',
  provider_order_id text,
  provider_reference text,
  last_error text,
  updated_at timestamptz not null default now(),
  primary key (order_id, provider)
);
create table if not exists public.fulfilment_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references public.orders(id) on delete cascade,
  provider text not null default 'qikink',
  provider_order_id text,
  provider_reference text,
  status text not null default 'queued',
  tracking_number text,
  tracking_url text,
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  provider_event_at timestamptz,
  provider_synced_at timestamptz
);
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider_event_id text unique,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.fulfilment_parts enable row level security;
alter table public.fulfilment_jobs enable row level security;
alter table public.payment_events enable row level security;
