-- KALA.ID REVIEW MODULE MIGRATION
-- Jalankan di Supabase SQL Editor setelah schema Kala.id yang lama.
alter table public.kala_reviews
  add column if not exists media_urls jsonb not null default '[]'::jsonb,
  add column if not exists verified boolean not null default false,
  add column if not exists status text not null default 'pending',
  add column if not exists variant text;

alter table public.kala_reviews drop constraint if exists kala_reviews_status_check;
alter table public.kala_reviews add constraint kala_reviews_status_check
  check (status in ('approved','pending','rejected'));

-- Existing reviews are retained but require admin moderation.
update public.kala_reviews r
set verified = (r.order_id is not null and exists (
  select 1 from public.kala_orders o
  where o.id=r.order_id and o.user_id=r.user_id and o.status='selesai'
)),
status = case when r.rating >= 4 and exists (
  select 1 from public.kala_orders o
  where o.id=r.order_id and o.user_id=r.user_id and o.status='selesai'
) then 'approved' else 'pending' end;

-- Storage bucket: public read for approved review media, authenticated upload only to own folder.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('kala-review-media','kala-review-media',true,52428800,
  array['image/jpeg','image/png','video/mp4'])
on conflict (id) do update set public=true,file_size_limit=52428800,
  allowed_mime_types=array['image/jpeg','image/png','video/mp4'];

drop policy if exists kala_review_media_upload on storage.objects;
create policy kala_review_media_upload on storage.objects for insert to authenticated
with check (bucket_id='kala-review-media' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists kala_review_media_read on storage.objects;
create policy kala_review_media_read on storage.objects for select
using (bucket_id='kala-review-media');

-- Derive verified + moderation status on the server; never trust client-provided flags.
create or replace function public.kala_review_before_insert()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_order public.kala_orders;
begin
  select * into v_order from public.kala_orders
    where id=new.order_id and user_id=auth.uid() for share;
  if not found or v_order.status <> 'selesai'
     or not (v_order.items @> jsonb_build_array(jsonb_build_object('productId',new.product_id))) then
    raise exception 'Ulasan hanya dapat dikirim untuk produk dari pesanan yang sudah diterima';
  end if;
  if exists(select 1 from public.kala_reviews r where r.order_id=new.order_id and r.product_id=new.product_id) then
    raise exception 'Produk pada pesanan ini sudah diulas';
  end if;
  new.user_id := auth.uid();
  new.verified := true;
  new.status := case when new.rating between 4 and 5 then 'approved' else 'pending' end;
  if jsonb_typeof(new.media_urls) <> 'array' or jsonb_array_length(new.media_urls)>5 then
    raise exception 'Media ulasan tidak valid';
  end if;
  return new;
end $$;
drop trigger if exists kala_review_validate_insert on public.kala_reviews;
create trigger kala_review_validate_insert before insert on public.kala_reviews
for each row execute function public.kala_review_before_insert();

-- Public can only read approved reviews; users can still read their own pending reviews.
drop policy if exists kala_reviews_read on public.kala_reviews;
create policy kala_reviews_read on public.kala_reviews for select
using (status='approved' or user_id=auth.uid());

drop policy if exists kala_reviews_add on public.kala_reviews;
create policy kala_reviews_add on public.kala_reviews for insert to authenticated
with check (user_id=auth.uid());

-- Admin moderation endpoint. Admin identity must be set in Supabase app_metadata.role.
create or replace function public.kala_moderate_review(p_review bigint,p_status text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Akses admin diperlukan';
  end if;
  if p_status not in ('approved','rejected') then raise exception 'Status moderasi tidak valid'; end if;
  update public.kala_reviews set status=p_status where id=p_review;
  if not found then raise exception 'Ulasan tidak ditemukan'; end if;
end $$;
revoke all on function public.kala_moderate_review(bigint,text) from public,anon;
grant execute on function public.kala_moderate_review(bigint,text) to authenticated;

grant select,insert on public.kala_reviews to authenticated;
