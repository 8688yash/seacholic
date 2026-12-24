-- Initial schema foundation. Apply in a fresh Supabase project, then review RLS before launch.
create extension if not exists pgcrypto;
create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text, created_at timestamptz not null default now());
create table if not exists public.products (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, description text not null default '', category text not null, collection text not null, active boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.product_variants (id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, sku text unique, supplier_sku text, size text, colour text, price_paise integer not null check(price_paise >= 0), supplier_cost_paise integer, active boolean not null default true);
create table if not exists public.orders (id uuid primary key default gen_random_uuid(), order_number text unique not null, customer_name text, user_id uuid references auth.users(id), email text not null, phone text, shipping_address jsonb not null default '{}', status text not null default 'pending_payment', currency text not null default 'INR', subtotal_paise integer not null, discount_paise integer not null default 0, shipping_paise integer not null default 0, total_paise integer not null, razorpay_order_id text unique, razorpay_payment_id text, created_at timestamptz not null default now());
create table if not exists public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, variant_id uuid references public.product_variants(id), item_snapshot jsonb not null, quantity integer not null check(quantity>0), unit_price_paise integer not null);
create table if not exists public.payment_events (id uuid primary key default gen_random_uuid(), provider_event_id text unique, event_type text not null, payload jsonb not null, processed_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.fulfilment_jobs (id uuid primary key default gen_random_uuid(), order_id uuid unique not null references public.orders(id), provider text not null default 'qikink', provider_order_id text, status text not null default 'queued', tracking_number text, tracking_url text, attempts integer not null default 0, last_error text, created_at timestamptz not null default now());
create table if not exists public.affiliate_applications (id uuid primary key default gen_random_uuid(), user_id uuid unique not null references auth.users(id) on delete cascade, email text not null, full_name text not null, phone text, profession text not null, city text, social_url text, invited_by_code text, status text not null default 'pending' check(status in ('pending','approved','rejected')), accepted_terms_at timestamptz not null, terms_version text not null, reviewed_by uuid references auth.users(id), reviewed_at timestamptz, review_note text, created_at timestamptz not null default now());
create table if not exists public.affiliate_profiles (user_id uuid primary key references auth.users(id), status text not null default 'pending' check(status in ('pending','approved','suspended')), referral_code text unique not null, invited_by_affiliate_id uuid references public.affiliate_profiles(user_id), commission_basis_points integer not null default 2000, created_at timestamptz not null default now());
create table if not exists public.affiliate_clicks (id uuid primary key default gen_random_uuid(), affiliate_id uuid not null references public.affiliate_profiles(user_id), referral_code text not null, created_at timestamptz not null default now());
create index if not exists affiliate_clicks_affiliate_created on public.affiliate_clicks(affiliate_id,created_at);
create table if not exists public.affiliate_attributions (id uuid primary key default gen_random_uuid(), order_id uuid unique not null references public.orders(id), affiliate_id uuid not null references public.affiliate_profiles(user_id), referral_code text not null, clicked_at timestamptz not null, attributed_at timestamptz not null default now());
create table if not exists public.commission_ledger (id uuid primary key default gen_random_uuid(), affiliate_id uuid not null references public.affiliate_profiles(user_id), order_id uuid not null references public.orders(id), commission_type text not null default 'direct' check(commission_type in ('direct','recruit_override','reversal')), rate_basis_points integer not null default 0, amount_paise integer not null, status text not null default 'pending' check(status in ('pending','approved','paid','reversed')), created_at timestamptz not null default now(), unique(affiliate_id,order_id,commission_type));
create table if not exists public.admin_audit_log (id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id), action text not null, entity_type text not null, entity_id text, detail jsonb not null default '{}', created_at timestamptz not null default now());
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_events enable row level security;
alter table public.fulfilment_jobs enable row level security;
alter table public.affiliate_profiles enable row level security;
alter table public.affiliate_applications enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.affiliate_attributions enable row level security;
alter table public.commission_ledger enable row level security;
alter table public.admin_audit_log enable row level security;
create policy "Public can read active products" on public.products for select using (active=true);
create policy "Public can read active variants" on public.product_variants for select using (active=true);
create policy "Users read own profile" on public.profiles for select using (auth.uid()=id);
create policy "Users update own profile" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
-- Orders, payment events, fulfilment and affiliate financial tables intentionally have no client write policy.
-- Affiliate application insertion/review and click/commission operations are server-only routes.
-- Add self-read dashboard policies for affiliate_profiles and commission_ledger only after reviewing
-- the role model. The service-role key must remain server-only.

-- Printrove details used by fulfilment callbacks and payment reconciliation.
alter table public.orders add column if not exists customer_name text;
alter table public.fulfilment_jobs add column if not exists tracking_number text;
alter table public.fulfilment_jobs add column if not exists tracking_url text;
alter table public.fulfilment_jobs add column if not exists provider_event_at timestamptz;


-- Qikink fulfilment reference and polling timestamp.
alter table public.fulfilment_jobs add column if not exists provider_reference text;
alter table public.fulfilment_jobs add column if not exists provider_synced_at timestamptz;

-- Admin-managed Seacholic retail prices for each Printrove variant.
create table if not exists public.printrove_variant_prices (
  variant_id text primary key,
  product_id bigint not null,
  sku text not null default '',
  retail_price_paise integer not null check (retail_price_paise > 0),
  updated_at timestamptz not null default now()
);
alter table public.printrove_variant_prices enable row level security;

-- Admin-controlled product overrides and inventory for the storefront catalogue.
create table if not exists public.product_admin_overrides (
  product_id text primary key,
  product_data jsonb not null,
  active boolean not null default true,
  inventory_count integer check (inventory_count is null or inventory_count >= 0),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.product_admin_overrides enable row level security;
alter table public.orders add column if not exists inventory_deducted_at timestamptz;
