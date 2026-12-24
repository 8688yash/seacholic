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

create or replace function public.deduct_paid_order_inventory(target_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  order_row public.orders%rowtype;
  item_row record;
  current_stock integer;
begin
  select * into order_row from public.orders where id = target_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if order_row.inventory_deducted_at is not null then return; end if;

  for item_row in
    select item_snapshot->>'sku' as product_id, sum(quantity)::integer as quantity
    from public.order_items where order_id = target_order_id
    group by item_snapshot->>'sku'
  loop
    update public.product_admin_overrides
      set inventory_count = inventory_count - item_row.quantity,
          updated_at = now()
      where product_id = item_row.product_id
        and inventory_count is not null
        and inventory_count >= item_row.quantity;
    if not found then
      select inventory_count into current_stock from public.product_admin_overrides
        where product_id = item_row.product_id;
      if found and current_stock is not null then
        raise exception 'Insufficient stock for product %', item_row.product_id;
      end if;
    end if;
  end loop;

  update public.orders set inventory_deducted_at = now() where id = target_order_id;
end;
$$;

revoke all on function public.deduct_paid_order_inventory(uuid) from public, anon, authenticated;
grant execute on function public.deduct_paid_order_inventory(uuid) to service_role;
