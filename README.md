# Kala.id

## Deploy (urutannya penting)
1. Supabase > SQL Editor: jalankan seluruh `supabase/setup.sql` (cadangkan database dulu).
2. Jalankan `insert into public.kala_admins (user_id) select id from auth.users where email = 'EMAIL-KAMU';`
3. Supabase > Authentication > URL Configuration: Site URL & Redirect URL = alamat `index.html` situs.
4. Push semua file ke GitHub Pages (termasuk `vendor/`), lalu muat ulang paksa (Ctrl+Shift+R).

## Mode demo (tanpa Supabase)
Buka `index.html?demo=1` atau `admin.html?demo=1`. Akun contoh: contoh@kala.id / contoh123.
Keluar dengan `?demo=0`. Mengulang data demo: hapus localStorage `kala_demo_v2`.

## Struktur
- `js/logic.js` aturan harga, total, status, validasi
- `js/data/` adapter Supabase dan demo (antarmukanya sama)
- `js/store/` sisi pembeli, `js/admin/` panel admin
- `supabase/setup.sql` skema, RLS, fungsi, storage
