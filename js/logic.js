/* Aturan bisnis: satu sumber untuk semua halaman. supabase/setup.sql memakai aturan yang sama di server. */
const STATUS = {
  belum_bayar: { label: 'Menunggu pembayaran', tone: 'warn' },
  dikemas: { label: 'Diproses', tone: 'warn' },
  dikirim: { label: 'Dikirim', tone: 'info' },
  selesai: { label: 'Selesai', tone: 'ok' },
  batal: { label: 'Dibatalkan', tone: 'bad' }
};
const PAID = ['dikemas', 'dikirim', 'selesai'];
const badge = s => `<span class="badge ${STATUS[s].tone}">${STATUS[s].label}</span>`;

const flashActive = settings => !!settings.flashEndsAt && new Date(settings.flashEndsAt) > new Date();
const inFlash = (p, s) => p.flashSale && flashActive(s);
const priceOf = (p, v, s) => (inFlash(p, s) && p.flashPrice ? p.flashPrice : p.price) + (v?.extra || 0);
const stockOf = p => p.variants.reduce((a, v) => a + v.stock, 0);
const minPrice = (p, s) => Math.min(...p.variants.map(v => priceOf(p, v, s)), Infinity) === Infinity ? priceOf(p, null, s) : Math.min(...p.variants.map(v => priceOf(p, v, s)));

function cartLines(cart, catalog) {
  return cart.map((item, index) => {
    const p = catalog.products.find(x => x.id === item.productId && x.active);
    const v = p?.variants.find(x => x.id === item.variantId);
    if (!v) return { ...item, index, missing: true, selected: false };
    const price = priceOf(p, v, catalog.settings);
    return { ...item, index, p, v, price, subtotal: price * item.qty, over: item.qty > v.stock };
  });
}

function totals(lines, voucher, settings) {
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const V = CONFIG.VOUCHER;
  const discount = voucher === V.code && subtotal >= V.minSubtotal ? Math.round(subtotal * V.percent / 100) : 0;
  const shipping = !lines.length || subtotal - discount >= settings.freeShippingMin ? 0 : settings.shippingCost;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

function validateRecipient(r) {
  const e = {};
  if ((r.name || '').trim().length < 3) e.name = 'Nama penerima minimal 3 karakter.';
  if (!/^(\+62|62|0)8\d{7,11}$/.test((r.phone || '').replace(/[\s-]/g, ''))) e.phone = 'Gunakan nomor HP Indonesia, contoh 081234567890.';
  if ((r.address || '').trim().length < 10) e.address = 'Tulis alamat lengkap (minimal 10 karakter).';
  if ((r.city || '').trim().length < 3) e.city = 'Kota atau kabupaten wajib diisi.';
  if (!/^\d{5}$/.test((r.postal || '').trim())) e.postal = 'Kode pos 5 digit.';
  return e;
}

function videoDuration(file) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video'), url = URL.createObjectURL(file);
    v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Video tidak bisa dibaca. Pastikan file MP4 yang valid.')); };
    v.src = url;
  });
}

async function checkMedia(file, kind, count) {
  const R = CONFIG.REVIEW, mb = file.size / 1048576;
  if (kind === 'image') {
    if (!['image/jpeg', 'image/png'].includes(file.type)) return `${file.name}: foto harus JPG atau PNG.`;
    if (mb > R.maxPhotoMB) return `${file.name}: maksimal ${R.maxPhotoMB} MB per foto.`;
    if (count >= R.maxPhotos) return `Maksimal ${R.maxPhotos} foto.`;
  } else {
    if (file.type !== 'video/mp4') return `${file.name}: video harus MP4.`;
    if (mb > R.maxVideoMB) return `${file.name}: maksimal ${R.maxVideoMB} MB.`;
    if (count >= 1) return 'Maksimal 1 video.';
    try { if (await videoDuration(file) > R.maxVideoSeconds + 0.5) return `Durasi video maksimal ${R.maxVideoSeconds} detik.`; }
    catch (e) { return e.message; }
  }
  return null;
}
