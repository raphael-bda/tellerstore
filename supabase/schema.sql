create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in (
    'Pokémon Comuns', 'Pokémon Shiny', 'Held Items', 'Mega Stones', 'Houses',
    'Contas', 'Decorações', 'Pokéballs', 'TMs', 'Addons'
  )),
  image_url text not null default '',
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  original_price numeric(10, 2),
  quantity integer not null default 0 check (quantity >= 0),
  status text not null default 'available' check (status in ('available', 'reserved', 'sold')),
  published_at timestamptz not null default now(),
  featured boolean not null default false,
  on_sale boolean not null default false,
  details jsonb not null default '{}'::jsonb,
  constraint products_original_price_check
    check (original_price is null or original_price >= price)
);

alter table public.products enable row level security;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

create policy "Anyone can read products" on public.products for select using (true);
create policy "Admins can insert products" on public.products for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update products" on public.products for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can delete products" on public.products for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "Public can view product images" on storage.objects for select
  using (bucket_id = 'product-images');
create policy "Admins can upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admins can delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');