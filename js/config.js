/* Konfigurasi. Anon/publishable key Supabase memang boleh publik; keamanan diatur RLS di supabase/setup.sql. */
const CONFIG = {
  SUPABASE_URL: 'https://sjofbqiqvzujifrtyaeg.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_thg9LqXS7C4JdTX1oAFoxQ_kiQs6jFl',
  CATEGORIES: ['Pria', 'Wanita', 'Outer', 'Celana', 'Aksesoris', 'Sepatu', 'Lainnya'],
  PAYMENTS: ['QRIS', 'GoPay', 'BCA Virtual Account', 'COD'],
  VOUCHER: { code: 'KALA20', percent: 20, minSubtotal: 100000 },
  REVIEW: { minComment: 10, maxPhotos: 5, maxPhotoMB: 2, maxVideoMB: 20, maxVideoSeconds: 60 }
};
