/* Pilih sumber data. ?demo=1 = mode demo (tersimpan), ?demo=0 = kembali ke Supabase. */
const ADMIN_NEXT = { belum_bayar: ['dikemas', 'batal'], dikemas: ['dikirim', 'batal'] };

function isDemo() {
  const q = new URLSearchParams(location.search).get('demo');
  try {
    if (q === '1') localStorage.setItem('kala_mode', 'demo');
    if (q === '0') localStorage.removeItem('kala_mode');
    return localStorage.getItem('kala_mode') === 'demo';
  } catch { return q === '1'; }
}
const createBackend = () => isDemo() ? createLocalBackend() : createSupabaseBackend();
const demoBanner = () => `<div class="demobar">Mode demo: data simulasi, tersimpan hanya di browser ini. <a href="?demo=0">Keluar mode demo</a></div>`;
