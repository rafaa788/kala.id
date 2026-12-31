-- KALA.ID: jalankan SELURUH file ini di Supabase > SQL Editor > Run.
-- Aman dijalankan ulang. Data lama (produk, pesanan, review) dipertahankan.
-- PENTING: deploy kode website baru bersamaan dengan menjalankan file ini.
begin;

-- ---------- tabel ----------
create table if not exists public.kala_products (
  id bigint primary key, name text not null, category text not null,
  price integer not null check (price >= 0), original_price integer,
  rating numeric(2,1) not null default 0, sold integer not null default 0,
  is_new boolean not null default false, flash_sale boolean not null default false,
  stock_sold integer not null default 0, stock_total integer not null default 20,
  stock integer not null default 0, image text, description text,
  sizes jsonb not null default '["All Size"]',
  colors jsonb not null default '[{"name":"Default","hex":"#999999"}]',
  is_active boolean not null default true
);
create table if not exists public.kala_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, address text, payment text not null default 'QRIS'
);
create table if not exists public.kala_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cart jsonb not null default '[]', wishlist jsonb not null default '[]'
);
create table if not exists public.kala_orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null, discount integer not null default 0, shipping integer not null default 0,
  total integer not null, address text not null, payment text not null,
  status text not null default 'belum_bayar' check (status in ('belum_bayar','dikemas','dikirim','selesai','batal')),
  created_at timestamptz not null default now()
);
create table if not exists public.kala_reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  order_id bigint not null references public.kala_orders(id) on delete cascade,
  product_id bigint not null references public.kala_products(id),
  reviewer text not null, rating integer not null check (rating between 1 and 5),
  comment text not null default '', created_at timestamptz not null default now(),
  unique (order_id, product_id)
);

alter table public.kala_products
  add column if not exists flash_price integer,
  add column if not exists images jsonb not null default '[]',
  add column if not exists material text,
  add column if not exists care text,
  add column if not exists size_guide text;
alter table public.kala_profiles add column if not exists city text, add column if not exists postal text;
alter table public.kala_orders
  add column if not exists email text,
  add column if not exists subtotal integer,
  add column if not exists voucher text,
  add column if not exists recipient jsonb,
  add column if not exists history jsonb not null default '[]';
alter table public.kala_reviews
  add column if not exists media jsonb not null default '[]',
  add column if not exists hidden boolean not null default false;

-- Perbaikan: id produk dulu tidak punya nilai otomatis, sehingga "Tambah produk" selalu gagal.
create sequence if not exists public.kala_products_new_id;
select setval('public.kala_products_new_id', greatest((select coalesce(max(id), 0) from public.kala_products), 100));
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='kala_products' and column_name='id' and is_identity='NO') then
    alter table public.kala_products alter column id set default nextval('public.kala_products_new_id');
  end if;
  -- jika pernah memakai skema multi-toko, kolom store_id tidak lagi wajib
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='kala_products' and column_name='store_id') then
    alter table public.kala_products alter column store_id drop not null;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='kala_orders' and column_name='store_id') then
    alter table public.kala_orders alter column store_id drop not null;
  end if;
end $$;

create table if not exists public.kala_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.kala_products(id) on delete cascade,
  color text not null, hex text not null default '#999999', size text not null,
  stock integer not null default 0 check (stock >= 0),
  extra integer not null default 0,
  archived boolean not null default false,
  unique (product_id, color, size)
);
create table if not exists public.kala_settings (
  id integer primary key check (id = 1),
  store_name text not null default 'Kala.id',
  flash_ends_at timestamptz,
  shipping_cost integer not null default 15000,
  free_shipping_min integer not null default 350000
);
insert into public.kala_settings (id, flash_ends_at) values (1, now() + interval '3 days') on conflict (id) do nothing;
create table if not exists public.kala_admins (user_id uuid primary key references auth.users(id) on delete cascade);

-- ---------- data awal (hanya jika toko masih kosong) ----------
insert into public.kala_products (id, name, category, price, original_price, is_new, flash_sale, stock, image, description, material, sizes, colors)
select * from (values
(1::bigint,'Kemeja Linen Relaxed Fit','Pria',189000,299000,true,true,50,'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=80','Kemeja katun linen yang sejuk dengan potongan relaxed.','Katun linen','["S","M","L","XL"]'::jsonb,'[{"name":"Putih Tulang","hex":"#F3EFE6"},{"name":"Terakota","hex":"#C84B31"},{"name":"Arang","hex":"#262626"}]'::jsonb),
(2,'Jaket Harrington Kanvas','Outer',349000,549000,true,true,50,'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80','Jaket kanvas twill tebal dengan resleting logam dan saku dalam.','Kanvas twill, furing katun','["S","M","L","XL"]','[{"name":"Hitam","hex":"#1B1B1B"},{"name":"Zaitun","hex":"#555E4B"}]'),
(3,'Blus Pleats Minimalis','Wanita',159000,249000,true,true,50,'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80','Blus lembut dengan lipit halus, tidak mudah kusut.',null,'["S","M","L","XL"]','[{"name":"Krem","hex":"#E8DACB"},{"name":"Hitam","hex":"#1A1A1A"}]'),
(4,'Celana Wide Leg Chino','Celana',229000,329000,false,true,50,'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80','Celana potongan lebar yang leluasa untuk bergerak.','Twill katun stretch','["S","M","L","XL"]','[{"name":"Khaki","hex":"#B9A389"},{"name":"Hitam","hex":"#1F1F1F"}]'),
(5,'Kaos Oversize Heavyweight','Pria',129000,179000,false,false,50,'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80','Kaos boxy tebal namun adem dengan kerah rib.','Katun combed 20s','["S","M","L","XL"]','[{"name":"Putih","hex":"#F5F5F5"},{"name":"Arang","hex":"#2B2B2B"}]'),
(6,'Cardigan Rajut Premium','Wanita',219000,319000,true,false,50,'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80','Cardigan rajut rapat dengan kancing senada.',null,'["S","M","L","XL"]','[{"name":"Cokelat Susu","hex":"#A68971"},{"name":"Krem","hex":"#EFE9DE"}]'),
(7,'Tote Bag Kanvas Minimalis','Aksesoris',119000,159000,false,false,50,'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=700&q=80','Tote bag kokoh dengan kompartemen laptop.','Kanvas 14 oz','["All Size"]','[{"name":"Natural","hex":"#E5DCCB"},{"name":"Hitam","hex":"#1F1F1F"}]'),
(8,'Sneakers Kanvas Retro','Sepatu',289000,399000,true,false,50,'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=700&q=80','Sneakers low-top dengan insole memory foam.','Kanvas, sol karet','["39","40","41","42","43"]','[{"name":"Putih/Gum","hex":"#EFECE6"},{"name":"Hitam","hex":"#1F1F1F"}]')
) as seed where not exists (select 1 from public.kala_products);

-- Bagi stok lama ke varian warna x ukuran (sekali saja per produk). Total stok tidak berubah.
insert into public.kala_variants (product_id, color, hex, size, stock)
select id, color, hex, size, stock / n + case when rn <= stock % n then 1 else 0 end
from (
  select p.id, p.stock, c.value->>'name' as color, coalesce(c.value->>'hex', '#999999') as hex, s.value as size,
         count(*) over (partition by p.id)::int as n,
         row_number() over (partition by p.id order by c.ordinality, s.ordinality)::int as rn
  from public.kala_products p,
       jsonb_array_elements(p.colors) with ordinality c,
       jsonb_array_elements_text(p.sizes) with ordinality s
  where not exists (select 1 from public.kala_variants v where v.product_id = p.id)
) x
on conflict do nothing;

-- ---------- keamanan ----------
create or replace function public.kala_is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from kala_admins where user_id = auth.uid()) $$;

alter table public.kala_products  enable row level security;
alter table public.kala_variants  enable row level security;
alter table public.kala_settings  enable row level security;
alter table public.kala_admins    enable row level security;
alter table public.kala_profiles  enable row level security;
alter table public.kala_user_data enable row level security;
alter table public.kala_orders    enable row level security;
alter table public.kala_reviews   enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname='public' and policyname like 'kala\_%' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy kala_products_read on public.kala_products for select using (is_active or public.kala_is_admin());
create policy kala_variants_read on public.kala_variants for select using (true);
create policy kala_settings_read on public.kala_settings for select using (true);
create policy kala_settings_admin on public.kala_settings for update to authenticated using (public.kala_is_admin()) with check (public.kala_is_admin());
create policy kala_profiles_own on public.kala_profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy kala_user_data_own on public.kala_user_data for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy kala_orders_read on public.kala_orders for select to authenticated using (user_id = auth.uid() or public.kala_is_admin());
create policy kala_reviews_read on public.kala_reviews for select using (not hidden or user_id = auth.uid() or public.kala_is_admin());
create policy kala_reviews_moderate on public.kala_reviews for update to authenticated using (public.kala_is_admin()) with check (public.kala_is_admin());
create policy kala_reviews_delete on public.kala_reviews for delete to authenticated using (public.kala_is_admin());

-- Rating hanya dari review yang tampil
drop view if exists public.kala_ratings;
create view public.kala_ratings as
  select product_id, round(avg(rating), 2) as avg_rating, count(*)::int as review_count
  from public.kala_reviews where not hidden group by product_id;

-- ---------- fungsi ----------
drop function if exists public.kala_checkout(jsonb, text);
create or replace function public.kala_checkout(p_items jsonb, p_voucher text, p_recipient jsonb, p_payment text)
returns public.kala_orders language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_set kala_settings; v_p kala_products; v_v kala_variants; v_item jsonb;
  v_qty int; v_price int; v_items jsonb := '[]'; v_subtotal int := 0; v_discount int := 0; v_shipping int; v_order kala_orders;
begin
  if v_user is null then raise exception 'Silakan masuk dulu'; end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then raise exception 'Keranjang kosong'; end if;
  if length(trim(coalesce(p_recipient->>'name',''))) < 3
     or regexp_replace(coalesce(p_recipient->>'phone',''), '[\s-]', '', 'g') !~ '^(\+62|62|0)8[0-9]{7,11}$'
     or length(trim(coalesce(p_recipient->>'address',''))) < 10
     or length(trim(coalesce(p_recipient->>'city',''))) < 3
     or coalesce(p_recipient->>'postal','') !~ '^[0-9]{5}$' then
    raise exception 'Data penerima belum lengkap';
  end if;
  if p_payment is null or p_payment not in ('QRIS','GoPay','BCA Virtual Account','COD') then raise exception 'Metode pembayaran tidak valid'; end if;
  select * into v_set from kala_settings where id = 1;

  for v_item in select value from jsonb_array_elements(p_items) order by (value->>'variantId')::bigint loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 then raise exception 'Jumlah barang tidak valid'; end if;
    select * into v_v from kala_variants where id = (v_item->>'variantId')::bigint and not archived for update;
    if not found then raise exception 'Ada produk yang sudah tidak tersedia'; end if;
    select * into v_p from kala_products where id = v_v.product_id and is_active;
    if not found then raise exception 'Ada produk yang sudah tidak tersedia'; end if;
    if v_v.stock < v_qty then raise exception 'Stok % (%, %) tinggal %', v_p.name, v_v.color, v_v.size, v_v.stock; end if;

    v_price := case when v_p.flash_sale and v_set.flash_ends_at > now() and coalesce(v_p.flash_price, 0) > 0
                    then v_p.flash_price else v_p.price end + v_v.extra;
    update kala_variants set stock = stock - v_qty where id = v_v.id;
    update kala_products set stock = greatest(0, stock - v_qty), sold = sold + v_qty where id = v_p.id;
    v_subtotal := v_subtotal + v_price * v_qty;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'productId', v_p.id, 'variantId', v_v.id, 'name', v_p.name, 'price', v_price, 'qty', v_qty, 'size', v_v.size, 'color', v_v.color));
  end loop;

  if upper(p_voucher) = 'KALA20' and v_subtotal >= 100000 then v_discount := round(v_subtotal * 0.2); end if;
  v_shipping := case when v_subtotal - v_discount >= v_set.free_shipping_min then 0 else v_set.shipping_cost end;

  insert into kala_orders (user_id, email, items, subtotal, discount, shipping, total, voucher, recipient, address, payment, history)
  values (v_user, (select email from auth.users where id = v_user), v_items, v_subtotal, v_discount, v_shipping,
          v_subtotal - v_discount + v_shipping, case when v_discount > 0 then 'KALA20' end, p_recipient,
          p_recipient->>'address', p_payment, jsonb_build_array(jsonb_build_object('status','belum_bayar','at', now())))
  returning * into v_order;
  return v_order;
end $$;

-- internal: pindah status + kembalikan stok bila batal
create or replace function public.kala_move(p_order bigint, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_order kala_orders; v_item jsonb;
begin
  update kala_orders set status = p_status,
    history = history || jsonb_build_array(jsonb_build_object('status', p_status, 'at', now()))
  where id = p_order returning * into v_order;
  if p_status = 'batal' then
    for v_item in select value from jsonb_array_elements(v_order.items) loop
      if v_item ? 'variantId' then
        update kala_variants set stock = stock + (v_item->>'qty')::int where id = (v_item->>'variantId')::bigint;
      else
        update kala_variants set stock = stock + (v_item->>'qty')::int
        where product_id = (v_item->>'productId')::bigint and color = v_item->>'color' and size = v_item->>'size';
      end if;
      update kala_products set stock = stock + (v_item->>'qty')::int, sold = greatest(0, sold - (v_item->>'qty')::int)
      where id = (v_item->>'productId')::bigint;
    end loop;
  end if;
end $$;

create or replace function public.kala_order_action(p_order bigint, p_action text)
returns void language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  select status into v_status from kala_orders where id = p_order and user_id = auth.uid() for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if p_action = 'bayar' and v_status = 'belum_bayar' then perform kala_move(p_order, 'dikemas');
  elsif p_action = 'terima' and v_status = 'dikirim' then perform kala_move(p_order, 'selesai');
  elsif p_action = 'batal' and v_status = 'belum_bayar' then perform kala_move(p_order, 'batal');
  else raise exception 'Aksi tidak bisa dilakukan untuk status ini'; end if;
end $$;

create or replace function public.kala_admin_status(p_order bigint, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  if not kala_is_admin() then raise exception 'Khusus admin'; end if;
  select status into v_status from kala_orders where id = p_order for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if (v_status = 'belum_bayar' and p_status in ('dikemas','batal')) or (v_status = 'dikemas' and p_status in ('dikirim','batal'))
  then perform kala_move(p_order, p_status);
  else raise exception 'Perubahan status tidak diizinkan'; end if;
end $$;

create or replace function public.kala_add_review(p_order bigint, p_product bigint, p_rating int, p_comment text, p_media jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_name text;
begin
  if not exists (select 1 from kala_orders where id = p_order and user_id = v_user and status = 'selesai'
                 and items @> jsonb_build_array(jsonb_build_object('productId', p_product))) then
    raise exception 'Review hanya untuk produk dari pesanan yang sudah selesai';
  end if;
  if p_rating is null or p_rating not between 1 and 5 or length(trim(coalesce(p_comment,''))) < 10 or length(p_comment) > 500 then
    raise exception 'Rating dan komentar wajib diisi';
  end if;
  if jsonb_typeof(p_media) is distinct from 'array'
     or (select count(*) from jsonb_array_elements(p_media) m where m->>'type' = 'image') > 5
     or (select count(*) from jsonb_array_elements(p_media) m where m->>'type' = 'video') > 1
     or exists (select 1 from jsonb_array_elements(p_media) m
                where coalesce(m->>'type','') not in ('image','video')
                   or coalesce(m->>'path','') not like v_user::text || '/%'
                   or coalesce(m->>'url','') not like 'https://%/kala-reviews/' || (m->>'path')) then
    raise exception 'Lampiran tidak valid';
  end if;
  select coalesce(nullif(trim(full_name),''), 'Pembeli') into v_name from kala_profiles where id = v_user;
  if v_name is null then
    select coalesce(nullif(raw_user_meta_data->>'full_name',''), 'Pembeli') into v_name from auth.users where id = v_user;
  end if;
  insert into kala_reviews (user_id, order_id, product_id, reviewer, rating, comment, media)
  values (v_user, p_order, p_product, v_name, p_rating, trim(p_comment), p_media);
exception when unique_violation then raise exception 'Produk ini sudah direview';
end $$;

create or replace function public.kala_admin_save_product(p_product jsonb, p_variants jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_id bigint := (p_product->>'id')::bigint; v jsonb; v_keep bigint[] := '{}'; v_vid bigint;
begin
  if not kala_is_admin() then raise exception 'Khusus admin'; end if;
  if coalesce(jsonb_array_length(p_variants), 0) = 0 then raise exception 'Minimal satu varian'; end if;
  if v_id is null then
    insert into kala_products (id, name, category, price, is_new)
    values (nextval('kala_products_new_id'), p_product->>'name', p_product->>'category', (p_product->>'price')::int, true)
    returning id into v_id;
  end if;
  update kala_products set
    name = p_product->>'name', category = p_product->>'category', price = (p_product->>'price')::int,
    original_price = (p_product->>'original_price')::int, flash_price = (p_product->>'flash_price')::int,
    flash_sale = (p_product->>'flash_sale')::boolean, is_active = (p_product->>'is_active')::boolean,
    image = p_product->>'image', images = coalesce(p_product->'images', '[]'), description = p_product->>'description',
    material = p_product->>'material', care = p_product->>'care', size_guide = p_product->>'size_guide'
  where id = v_id;
  for v in select value from jsonb_array_elements(p_variants) loop
    insert into kala_variants (product_id, color, hex, size, stock, extra)
    values (v_id, v->>'color', v->>'hex', v->>'size', (v->>'stock')::int, (v->>'extra')::int)
    on conflict (product_id, color, size) do update set hex = excluded.hex, stock = excluded.stock, extra = excluded.extra, archived = false
    returning id into v_vid;
    v_keep := v_keep || v_vid;
  end loop;
  -- varian yang dihapus admin diarsipkan agar pesanan lama tetap punya rujukan
  update kala_variants set archived = true, stock = 0 where product_id = v_id and id <> all (v_keep);
  update kala_products set stock = (select coalesce(sum(stock), 0) from kala_variants where product_id = v_id and not archived) where id = v_id;
  return v_id;
end $$;

create or replace function public.kala_admin_delete_product(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not kala_is_admin() then raise exception 'Khusus admin'; end if;
  if exists (select 1 from kala_orders where items @> jsonb_build_array(jsonb_build_object('productId', p_id))) then
    raise exception using errcode = '23503', message = 'Produk sudah punya pesanan';
  end if;
  delete from kala_products where id = p_id;
end $$;

-- ---------- hak akses ----------
revoke all on function public.kala_checkout(jsonb,text,jsonb,text), public.kala_order_action(bigint,text), public.kala_admin_status(bigint,text),
  public.kala_add_review(bigint,bigint,int,text,jsonb), public.kala_admin_save_product(jsonb,jsonb), public.kala_admin_delete_product(bigint),
  public.kala_move(bigint,text) from public, anon, authenticated;
grant execute on function public.kala_checkout(jsonb,text,jsonb,text), public.kala_order_action(bigint,text), public.kala_admin_status(bigint,text),
  public.kala_add_review(bigint,bigint,int,text,jsonb), public.kala_admin_save_product(jsonb,jsonb), public.kala_admin_delete_product(bigint) to authenticated;
grant execute on function public.kala_is_admin() to anon, authenticated;

revoke insert, update, delete on public.kala_products, public.kala_variants, public.kala_orders, public.kala_reviews, public.kala_settings, public.kala_admins from anon, authenticated;
grant select on public.kala_products, public.kala_variants, public.kala_reviews, public.kala_settings, public.kala_ratings to anon, authenticated;
grant select on public.kala_orders to authenticated;
grant update (hidden), delete on public.kala_reviews to authenticated;
grant update on public.kala_settings to authenticated;
grant select, insert, update on public.kala_profiles, public.kala_user_data to authenticated;

-- ---------- penyimpanan foto/video review ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kala-reviews', 'kala-reviews', true, 20971520, array['image/jpeg','image/png','video/mp4'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists kala_media_upload on storage.objects;
create policy kala_media_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'kala-reviews' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists kala_media_select on storage.objects;
create policy kala_media_select on storage.objects for select to authenticated
  using (bucket_id = 'kala-reviews' and ((storage.foldername(name))[1] = auth.uid()::text or public.kala_is_admin()));
drop policy if exists kala_media_delete on storage.objects;
create policy kala_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'kala-reviews' and (public.kala_is_admin() or ((storage.foldername(name))[1] = auth.uid()::text
    and not exists (select 1 from public.kala_reviews r where r.media @> jsonb_build_array(jsonb_build_object('path', name))))));

-- ---------- realtime ----------
do $$ declare t text; begin
  foreach t in array array['kala_products','kala_variants','kala_orders','kala_reviews','kala_settings'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
commit;

-- ---------- JADIKAN AKUNMU ADMIN (jalankan sekali, ganti emailnya) ----------
-- insert into public.kala_admins (user_id) select id from auth.users where email = 'email-kamu@contoh.com';
