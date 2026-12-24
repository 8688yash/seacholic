-- One customer order can contain products fulfilled by different providers.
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
alter table public.fulfilment_parts enable row level security;
