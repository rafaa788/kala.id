# Laporan perbaikan Kala.id

## Cara pengujian dan batasannya
- Versi asli dijalankan di Chromium dengan server Supabase tiruan. Versi baru diuji end-to-end di mode demo (desktop 1280px, cek scroll horizontal 375px).
- `setup.sql` diuji di PostgreSQL 16 lokal (instalasi baru, dijalankan dua kali, dan upgrade dari skema lama), dengan tiruan `auth` dan `storage`.
- Adapter Supabase hanya diuji untuk alur katalog, login, keranjang, checkout terhadap server tiruan.
- **Belum diuji:** Supabase asli Anda, situs GitHub Pages, email konfirmasi/reset, Google login, upload ke Storage asli, realtime, perangkat fisik/Safari.

## Akar masalah "Produk tidak ditemukan / 8 produk"
- Teks "Produk tidak ditemukan", "8 produk", dan "Pesanan Berhasil!" tertulis statis di HTML lama. Alat yang membaca HTML tanpa menjalankan JavaScript akan melihat semuanya, walau tersembunyi di browser. Jadi itu belum tentu gejala nyata.
- Gejala yang terbukti: (a) pengunjung tanpa login langsung dilempar ke halaman login, tidak bisa melihat produk; (b) selama Supabase belum menjawab, layar menampilkan "8 produk" dengan grid kosong tanpa indikator memuat.
- Perbaikan: katalog terbuka untuk tamu, ada status memuat/gagal/kosong, jumlah produk dihitung dari data yang sama dengan grid, tidak ada angka statis.

## Tugas 1 & 2: bug yang ditemukan
| Fitur (versi lama) | Akar masalah | Solusi |
|---|---|---|
| Voucher di desktop selalu "tidak valid" (terbukti) | Membaca input versi mobile karena dua DOM dengan ID kembar | Satu DOM responsif |
| Qty 61 padahal stok 50 (terbukti) | Keranjang tidak membaca stok | Qty dibatasi stok; server menolak juga |
| Supabase gagal dimuat: error `Cannot read properties of null (reading 'id')` (terbukti) | Lanjut jalan tanpa sesi | Layar gagal dengan tombol coba lagi |
| Admin: "Could not find the table kala_stores" (terbukti terhadap skema repo) | `admin.js` memakai tabel/fungsi yang tidak ada di `setup.sql` | Admin ditulis ulang sesuai skema |
| Tambah produk admin gagal | `kala_products.id` tanpa nilai otomatis | Sequence default |
| Countdown kembali ke 02:45:18 tiap refresh | Durasi statis di `config.js` | Waktu berakhir disimpan di `kala_settings` |
| Stok flash sale "18/20" berbeda dari stok asli | Dua angka stok terpisah | Satu sumber: stok varian |
| Warna/ukuran tidak mengubah harga/stok; status stok tidak tampil | Tidak ada tabel varian | `kala_variants` |
| Rating/review 4.9 tanpa review | Angka statis | Dihitung dari review yang tampil |
| "Dikirim ke Sukatani, Depok", notifikasi "2 promo" | Teks palsu | Dihapus |
| Checkout tanpa nama/telepon | Hanya alamat | Form penerima tervalidasi (klien & server) |

Status per fitur setelah perbaikan (lulus uji browser mode demo): katalog, filter, pencarian, countdown, detail, varian, keranjang, voucher, persist setelah refresh, badge, checkout, halaman sukses, stok berkurang, batal mengembalikan stok, riwayat & pelacakan, daftar, login akun contoh, profil, favorit, banner offline, gagal memuat.
Konsol pada mode demo: 0 error. Peringatan Tailwind CDN hilang karena Tailwind, Lucide, dan CDN lain sudah tidak dipakai.

## Tugas 3-5: admin
- Desain sesuai spesifikasi Anda; ikon SVG buatan sendiri; detail di panel samping; satu tombol utama per tampilan.
- Grafik (Chart.js lokal): tren 14 hari/8 minggu, produk terlaris, status; rating produk berupa tabel.
- Laporan: ringkasan dengan filter tanggal, daftar pesanan + filter status, produk, review, ekspor CSV.
- Definisi: pendapatan = pesanan Diproses/Dikirim/Selesai, tanpa ongkir. Pendapatan per produk sebelum diskon voucher.
- Halaman yang berubah: Keuangan digabung ke Laporan; Toko Saya menjadi Pengaturan (deskripsi, slug `?toko=`, alamat, dan nama pemilik tidak dibawa); Promosi (hanya hiasan) dihapus. Tabel `kala_stores` Anda, jika ada, tidak dihapus.

## Tugas 6: review foto & video
- Hanya pembeli dengan pesanan Selesai; satu review per produk per pesanan; diperiksa di server (`kala_add_review`).
- Rating & komentar (min. 10 karakter) wajib; 5 foto JPG/PNG 2 MB; 1 video MP4 20 MB 60 detik; pratinjau; filter; perbesar foto; putar video.
- Moderasi: sembunyikan, tampilkan lagi, hapus.
- Penyimpanan: Supabase Storage bucket `kala-reviews`; mode demo memakai IndexedDB.
- Batas yang perlu diketahui: bucket bersifat publik, jadi file dari review yang **disembunyikan** masih bisa dibuka oleh orang yang sudah punya URL-nya (hapus permanen akan menghapus file). Durasi video hanya diperiksa di browser.

## Yang perlu Anda putuskan atau periksa
- Data bahan, ukuran, dan perawatan: di Supabase sebagian kosong; isi lewat admin. Di mode demo isinya contoh.
- Stok lama dibagi rata ke varian; sesuaikan dengan stok fisik.
- Harga flash sale kosong sampai Anda isi; countdown awal 3 hari.
- Pembayaran masih simulasi (pembeli bisa menekan "Bayar" sendiri). Jangan dipakai berjualan sungguhan sebelum ada payment gateway.
- Produk dengan satu foto menampilkan "Detail" berupa perbesaran foto utama.

## Perubahan kode
Sisi web ditulis ulang, jadi diff per baris tidak praktis. Lihat `README.md` untuk struktur; `git status` / `git diff` di folder ini menampilkan semua perubahan (belum di-commit).
