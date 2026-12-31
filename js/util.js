const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupiah = n => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const tanggal = (d, time) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...(time && { hour: '2-digit', minute: '2-digit' }) });
const dayKey = d => new Date(d).toLocaleDateString('sv-SE'); // YYYY-MM-DD, zona waktu lokal
const orderNo = id => 'KALA-' + String(id).padStart(5, '0');

/* Ikon garis buatan sendiri (tanpa library ikon). */
const ICON_PATHS = {
  cari: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  tas: '<path d="M5 8h14l-1 12H6z"/><path d="M9 10V7a3 3 0 016 0v3"/>',
  hati: '<path d="M12 19.5C7 16 4 13 4 9.6 4 7.4 5.7 6 7.7 6c1.800 0 3.3 1 4.300 2.700C13 7 14.500 6 16.300 6c2 0 3.700 1.400 3.700 3.600 0 3.400-3 6.400-8 9.900z"/>',
  rumah: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  orang: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"/>',
  nota: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  bintang: '<path d="M12 4l2.4 5 5.400.7-4 3.800 1 5.400-4.800-2.700-4.800 2.700 1-5.400-4-3.800 5.400-.7z"/>',
  silang: '<path d="M6 6l12 12M18 6L6 18"/>',
  kiri: '<path d="M14 6l-6 6 6 6"/>',
  kotak: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>',
  grafik: '<path d="M4 4v16h16"/><path d="M8 16v-5M12 16V8M16 16v-7"/>',
  gigi: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  ulas: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  cek: '<path d="M5 12.5l4.500 4.500L19 7.500"/>'
};
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
const stars = n => `<span class="stars" role="img" aria-label="${n} dari 5 bintang">${[1, 2, 3, 4, 5].map(i => icon('bintang', i <= Math.round(n) ? 'on' : '')).join('')}</span>`;

function toast(message) {
  let el = $('#toast');
  if (!el) { el = document.body.appendChild(document.createElement('div')); el.id = 'toast'; el.setAttribute('role', 'status'); }
  el.textContent = message; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200);
}

function friendlyError(e) {
  const m = e?.message || String(e);
  if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(m)) return 'Tidak bisa terhubung ke server. Periksa koneksi internet.';
  if (/schema cache|does not exist|could not find/i.test(m)) return 'Database belum diperbarui. Jalankan supabase/setup.sql di Supabase (SQL Editor).';
  if (/invalid login credentials/i.test(m)) return 'Email atau password salah.';
  if (/email not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Cek kotak masuk atau spam.';
  if (/already registered/i.test(m)) return 'Email sudah terdaftar. Silakan masuk.';
  if (/rate limit/i.test(m)) return 'Terlalu banyak percobaan. Coba lagi nanti.';
  return m;
}
