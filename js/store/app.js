/* Inti aplikasi customer: state, sesi, keranjang, router. */
const S = {
  backend: null, catalog: null, user: null, profile: null, orders: [], reviewed: [], cart: [], wishlist: [],
  category: 'Semua', sort: 'populer', query: '', voucher: null, error: null, loaded: false, recovery: false, after: null
};
const VIEWS = {};   // nama rute -> fungsi(args) yang mengisi #app
const ACTIONS = {}; // data-act -> fungsi(element, event)
const FORMS = {};   // data-form -> fungsi(form)
const app = () => $('#app');
const route = () => location.hash.startsWith('#/') ? location.hash.slice(2).split('/') : [''];
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
const product = id => S.catalog.products.find(p => p.id === Number(id));
const img = (p, cls = '') => `<span class="img ${cls}" data-alt="${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.remove()"></span>`;
const emptyState = (title, text, action = '') => `<div class="state"><h2>${title}</h2><p>${text}</p>${action}</div>`;
const needLogin = text => {
  S.after = location.hash;
  app().innerHTML = emptyState('Masuk dulu', text, '<a class="btn primary" href="#/masuk">Masuk atau daftar</a>');
};

const guest = {
  get() { try { return JSON.parse(localStorage.getItem('kala_guest_' + (S.backend.demo ? 'demo' : 'live'))) || { cart: [], wishlist: [] }; } catch { return { cart: [], wishlist: [] }; } },
  set(v) { try { localStorage.setItem('kala_guest_' + (S.backend.demo ? 'demo' : 'live'), JSON.stringify(v)); } catch {} }
};

let saveQueue = Promise.resolve();
function persist() {
  const data = { cart: S.cart, wishlist: S.wishlist };
  if (!S.user) guest.set(data);
  else {
    const copy = JSON.parse(JSON.stringify(data));
    saveQueue = saveQueue.then(() => S.backend.saveUserData(copy)).catch(e => toast('Keranjang gagal disimpan: ' + friendlyError(e)));
  }
  updateBadge();
}
function updateBadge() {
  const n = S.cart.reduce((a, i) => a + i.qty, 0), el = $('#cart-badge');
  el.textContent = n; el.hidden = !n;
}

async function loadSession() {
  S.user = await S.backend.user();
  // Keranjang dari versi lama hanya menyimpan warna + ukuran: ubah ke id varian.
  const upgrade = cart => cart.map(i => i.variantId ? i : { ...i, variantId: product(i.productId)?.variants.find(v => v.size === i.size && v.color === i.color)?.id });
  if (!S.user) {
    Object.assign(S, { profile: null, orders: [], reviewed: [], ...guest.get() });
    return;
  }
  const [profile, data, orders, reviewed] = await Promise.all([S.backend.getProfile(), S.backend.getUserData(), S.backend.myOrders(), S.backend.myReviews()]);
  Object.assign(S, { profile, orders, reviewed, cart: upgrade(data.cart), wishlist: data.wishlist });
  const g = guest.get(); // gabungkan keranjang tamu setelah login
  if (g.cart.length || g.wishlist.length) {
    g.cart.forEach(i => { const same = S.cart.find(c => c.variantId === i.variantId); if (same) same.qty = Math.max(same.qty, i.qty); else S.cart.push(i); });
    S.wishlist = [...new Set([...S.wishlist, ...g.wishlist])];
    await S.backend.saveUserData({ cart: S.cart, wishlist: S.wishlist });
    guest.set({ cart: [], wishlist: [] });
  }
}

async function reload() {
  S.catalog = await S.backend.catalog();
  await loadSession();
  S.loaded = true; S.error = null;
  updateBadge();
}

function render() {
  const [name = '', ...args] = route();
  const storeName = S.catalog?.settings.storeName;
  if (storeName) { document.title = storeName; const [a, ...b] = storeName.split('.'); $('.logo').innerHTML = esc(a) + (b.length ? `<span>.${esc(b.join('.'))}</span>` : ''); }
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
  $('#notice-bar').innerHTML = (S.backend?.demo ? demoBanner() : '') + (navigator.onLine ? '' : '<div class="offline">Koneksi internet terputus. Data yang tampil mungkin belum terbaru.</div>');
  if (S.error) {
    app().innerHTML = emptyState('Gagal memuat toko', esc(S.error), `<button class="btn primary" data-act="retry">Coba lagi</button> ${S.backend?.demo ? '' : '<a class="btn" href="?demo=1">Buka mode demo</a>'}`);
    return;
  }
  if (!S.loaded) { app().innerHTML = '<div class="grid">' + '<div class="card skeleton"></div>'.repeat(8) + '</div>'; return; }
  (VIEWS[name] || (() => app().innerHTML = emptyState('Halaman tidak ditemukan', 'Alamat yang dibuka tidak ada.', '<a class="btn primary" href="#/">Ke beranda</a>')))(args);
}

async function refresh() {
  try { await reload(); } catch (e) { console.error(e); S.error = friendlyError(e); }
  render();
}

let changeTimer;
function onRemoteChange() {
  clearTimeout(changeTimer);
  changeTimer = setTimeout(async () => {
    try { await saveQueue; await reload(); } catch (e) { console.error(e); return; }
    if (!['checkout', 'review', 'masuk', 'daftar', 'sandi-baru'].includes(route()[0]) && !(route()[0] === 'akun' && document.activeElement?.form)) render();
  }, 300);
}

ACTIONS.retry = () => { S.error = null; S.loaded = false; render(); S.backend ? refresh() : location.reload(); };

async function start() {
  $$('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) { e.preventDefault(); ACTIONS[el.dataset.act]?.(el, e); }
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const btn = $('[type=submit]', form);
    if (btn?.disabled) return;
    if (btn) btn.disabled = true;
    try { await FORMS[form.dataset.form](form, e.submitter); }
    catch (err) { console.error(err); toast(friendlyError(err)); }
    finally { if (btn?.isConnected) btn.disabled = false; }
  });
  $('#search').addEventListener('input', e => { S.query = e.target.value; if (route()[0]) go('#/'); else if (S.loaded) renderGrid(); });
  $('#search-form').addEventListener('submit', e => { e.preventDefault(); go('#/'); $('#products')?.scrollIntoView(); });
  const box = $('#lightbox');
  box.addEventListener('click', () => box.close());
  addEventListener('hashchange', () => { if (!location.hash || location.hash.startsWith('#/')) { render(); scrollTo(0, 0); } });
  addEventListener('online', refresh);
  addEventListener('offline', render);

  try {
    S.backend = createBackend();
    await S.backend.init(onRemoteChange, () => { S.recovery = true; go('#/sandi-baru'); });
  } catch (e) { console.error(e); S.error = friendlyError(e); render(); return; }
  render();
  await refresh();
}
