alter table public.products
  add column if not exists original_price numeric(10, 2);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_original_price_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_original_price_check
      check (original_price is null or original_price >= price);
  end if;
end $$;