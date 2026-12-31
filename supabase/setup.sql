-- KALA.ID: jalankan seluruh file ini di Supabase > SQL Editor > Run.
-- Aman dijalankan ulang. Semua tabel berawalan kala_ supaya tidak bentrok.

create table if not exists public.kala_products (
  id bigint primary key,
  name text not null,
  category text not null,
  price integer not null check (price >= 0),
  original_price integer,
  rating numeric(2,1) not null default 0,
  sold integer not null default 0,
  is_new boolean not null default false,
  flash_sale boolean not null default false,
  stock_sold integer not null default 0,
  stock_total integer not null default 20,
  stock integer not null default 0 check (stock >= 0),
  image text,
  description text,
  sizes jsonb not null default '["All Size"]',
  colors jsonb not null default '[{"name":"Default","hex":"#999999"}]',
  is_active boolean not null default true
);

create table if not exists public.kala_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  address text,
  payment text not null default 'QRIS'
);

create table if not exists public.kala_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cart jsonb not null default '[]',
  wishlist jsonb not null default '[]'
);

create table if not exists public.kala_orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null,
  discount integer not null default 0,
  shipping integer not null default 0,
  total integer not null,
  address text not null,
  payment text not null,
  status text not null default 'belum_bayar'
    check (status in ('belum_bayar','dikemas','dikirim','selesai','batal')),
  created_at timestamptz not null default now()
);

create table if not exists public.kala_reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  order_id bigint not null references public.kala_orders(id) on delete cascade,
  product_id bigint not null references public.kala_products(id),
  reviewer text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);

-- Keamanan: setiap orang hanya bisa melihat dan mengubah datanya sendiri
alter table public.kala_products  enable row level security;
alter table public.kala_profiles  enable row level security;
alter table public.kala_user_data enable row level security;
alter table public.kala_orders    enable row level security;
alter table public.kala_reviews   enable row level security;

drop policy if exists kala_products_read on public.kala_products;
create policy kala_products_read on public.kala_products for select using (is_active);

drop policy if exists kala_profiles_own on public.kala_profiles;
create policy kala_profiles_own on public.kala_profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists kala_user_data_own on public.kala_user_data;
create policy kala_user_data_own on public.kala_user_data for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists kala_orders_read on public.kala_orders;
create policy kala_orders_read on public.kala_orders for select to authenticated
  using (user_id = auth.uid());

drop policy if exists kala_reviews_read on public.kala_reviews;
create policy kala_reviews_read on public.kala_reviews for select using (true);

drop policy if exists kala_reviews_add on public.kala_reviews;
create policy kala_reviews_add on public.kala_reviews for insert to authenticated
  with check (user_id = auth.uid() and exists (
    select 1 from public.kala_orders o
    where o.id = order_id and o.user_id = auth.uid() and o.status = 'selesai'
      and o.items @> jsonb_build_array(jsonb_build_object('productId', product_id))
  ));

-- Checkout: harga dan stok dihitung di server, tidak bisa dicurangi dari browser
create or replace function public.kala_checkout(p_items jsonb, p_voucher text default null)
returns public.kala_orders
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_profile kala_profiles;
  v_product kala_products;
  v_item jsonb;
  v_qty integer;
  v_items jsonb := '[]';
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_shipping integer;
  v_order kala_orders;
begin
  if v_user is null then raise exception 'Silakan login dulu'; end if;
  select * into v_profile from kala_profiles where id = v_user;
  if coalesce(trim(v_profile.address), '') = '' then
    raise exception 'Isi alamat pengiriman dulu';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then raise exception 'Keranjang kosong'; end if;

  for v_item in select value from jsonb_array_elements(p_items) order by (value->>'productId')::bigint loop
    v_qty := (v_item->>'qty')::integer;
    if v_qty is null or v_qty < 1 then raise exception 'Jumlah barang tidak valid'; end if;

    select * into v_product from kala_products
      where id = (v_item->>'productId')::bigint and is_active for update;
    if not found then raise exception 'Produk tidak tersedia'; end if;
    if v_product.stock < v_qty then
      raise exception 'Stok % tinggal %', v_product.name, v_product.stock;
    end if;

    update kala_products set
      stock = stock - v_qty,
      sold = sold + v_qty,
      stock_sold = case when flash_sale then least(stock_total, stock_sold + v_qty) else stock_sold end
    where id = v_product.id;

    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'productId', v_product.id, 'name', v_product.name, 'price', v_product.price,
      'qty', v_qty, 'size', v_item->>'size', 'color', v_item->>'color'));
  end loop;

  if upper(p_voucher) = 'KALA20' and v_subtotal >= 100000 then
    v_discount := round(v_subtotal * 0.2);
  end if;
  v_shipping := case when v_subtotal - v_discount >= 350000 then 0 else 15000 end;

  insert into kala_orders (user_id, items, discount, shipping, total, address, payment)
  values (v_user, v_items, v_discount, v_shipping, v_subtotal - v_discount + v_shipping,
          v_profile.address, v_profile.payment)
  returning * into v_order;
  return v_order;
end $$;

-- Aksi pembeli pada pesanan: bayar (simulasi), batal, terima
create or replace function public.kala_order_action(p_order bigint, p_action text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_order kala_orders;
  v_item jsonb;
begin
  select * into v_order from kala_orders
    where id = p_order and user_id = auth.uid() for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;

  if p_action = 'bayar' and v_order.status = 'belum_bayar' then
    update kala_orders set status = 'dikemas' where id = p_order;
  elsif p_action = 'terima' and v_order.status = 'dikirim' then
    update kala_orders set status = 'selesai' where id = p_order;
  elsif p_action = 'batal' and v_order.status = 'belum_bayar' then
    update kala_orders set status = 'batal' where id = p_order;
    for v_item in select value from jsonb_array_elements(v_order.items) loop
      update kala_products set
        stock = stock + (v_item->>'qty')::integer,
        sold = greatest(0, sold - (v_item->>'qty')::integer),
        stock_sold = case when flash_sale then greatest(0, stock_sold - (v_item->>'qty')::integer) else stock_sold end
      where id = (v_item->>'productId')::bigint;
    end loop;
  else
    raise exception 'Aksi tidak bisa dilakukan untuk status ini';
  end if;
end $$;

revoke all on function public.kala_checkout(jsonb, text) from public, anon;
revoke all on function public.kala_order_action(bigint, text) from public, anon;
grant execute on function public.kala_checkout(jsonb, text) to authenticated;
grant execute on function public.kala_order_action(bigint, text) to authenticated;

grant select on public.kala_products, public.kala_reviews to anon, authenticated;
grant select on public.kala_orders to authenticated;
grant insert on public.kala_reviews to authenticated;
grant select, insert, update on public.kala_profiles, public.kala_user_data to authenticated;

-- Realtime
do $$
declare t text;
begin
  foreach t in array array['kala_products','kala_orders','kala_user_data','kala_profiles','kala_reviews'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Data barang yang sudah ada di website
insert into public.kala_products
(id, name, category, price, original_price, rating, sold, is_new, flash_sale, stock_sold, stock_total, stock, image, description, sizes, colors)
values
(1, 'Kemeja Linen Relaxed Fit', 'Pria', 189000, 299000, 4.9, 1240, true, true, 18, 20, 50,
 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=80',
 'Kemeja berbahan katun linen breathable yang sejuk dan rapi sepanjang hari. Potongan relaxed modern yang mudah dipadukan dengan chino maupun celana pendek.',
 '["S","M","L","XL"]', '[{"name":"Putih Tulang","hex":"#F3EFE6"},{"name":"Terakota","hex":"#C84B31"},{"name":"Arang","hex":"#262626"}]'),
(2, 'Jaket Harrington Kanvas', 'Outer', 349000, 549000, 4.8, 842, true, true, 15, 20, 50,
 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80',
 'Jaket luar ikonik berbahan kanvas twill tebal dengan furing katun halus. Dilengkapi resleting logam YKK dan saku tersembunyi di bagian dalam.',
 '["S","M","L","XL"]', '[{"name":"Hitam","hex":"#1B1B1B"},{"name":"Zaitun","hex":"#555E4B"},{"name":"Cokelat Tua","hex":"#5B4636"}]'),
(3, 'Blus Pleats Minimalis', 'Wanita', 159000, 249000, 4.9, 960, true, true, 17, 20, 50,
 'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80',
 'Blus lembut dengan aksen lipit halus yang memberi siluet anggun tanpa usaha. Tidak mudah kusut dan ideal untuk ngantor maupun hangout.',
 '["S","M","L","XL"]', '[{"name":"Krem","hex":"#E8DACB"},{"name":"Terakota","hex":"#C84B31"},{"name":"Hitam","hex":"#1A1A1A"}]'),
(4, 'Celana Wide Leg Chino', 'Celana', 229000, 329000, 4.8, 615, false, true, 12, 20, 50,
 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80',
 'Celana potongan lebar yang memberikan ruang gerak maksimal dengan bahan twill katun stretch premium yang awet dan tidak mudah pudar.',
 '["S","M","L","XL"]', '[{"name":"Khaki","hex":"#B9A389"},{"name":"Hitam","hex":"#1F1F1F"},{"name":"Abu Tua","hex":"#4A4E54"}]'),
(5, 'Kaos Oversize Heavyweight', 'Pria', 129000, 179000, 4.7, 2150, false, false, 0, 20, 50,
 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80',
 'Kaos potongan boxy berbahan katun combed 20s yang tebal namun tetap adem. Kerah rib kokoh yang tidak mudah melar setelah dicuci.',
 '["S","M","L","XL"]', '[{"name":"Putih","hex":"#F5F5F5"},{"name":"Arang","hex":"#2B2B2B"},{"name":"Moka","hex":"#7A5C48"}]'),
(6, 'Cardigan Rajut Premium', 'Wanita', 219000, 319000, 4.9, 730, true, false, 0, 20, 50,
 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80',
 'Cardigan rajut lembut bertekstur rapat dengan kancing warna senada. Nyaman sebagai luaran di ruangan ber-AC atau sore hari.',
 '["S","M","L","XL"]', '[{"name":"Cokelat Susu","hex":"#A68971"},{"name":"Krem","hex":"#EFE9DE"},{"name":"Hitam","hex":"#1A1A1A"}]'),
(7, 'Tote Bag Kanvas Minimalis', 'Aksesoris', 119000, 159000, 4.8, 1480, false, false, 0, 20, 50,
 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=700&q=80',
 'Tote bag kanvas 14oz yang kokoh dengan kompartemen laptop 14 inci dan saku dalam berresleting untuk menyimpan dompet & kunci.',
 '["All Size"]', '[{"name":"Natural","hex":"#E5DCCB"},{"name":"Hitam","hex":"#1F1F1F"}]'),
(8, 'Sneakers Kanvas Retro', 'Sepatu', 289000, 399000, 4.9, 890, true, false, 0, 20, 50,
 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=700&q=80',
 'Sneakers low-top dengan sol vulkanisir fleksibel dan insole empuk memory foam. Desain bersih yang masuk dengan segala outfit.',
 '["39","40","41","42","43"]', '[{"name":"Putih/Gum","hex":"#EFECE6"},{"name":"Hitam","hex":"#1F1F1F"}]')
on conflict (id) do nothing;
