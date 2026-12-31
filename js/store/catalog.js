/* Beranda, detail produk, favorit, dan tampilan review. */
const SLIDES = [
  ['Kemeja dan atasan untuk cuaca tropis', 'Bahan adem, potongan santai.', 'Pria'],
  ['Luaran untuk ruangan ber-AC', 'Jaket kanvas dan cardigan rajut.', 'Outer'],
  [`Hemat ${CONFIG.VOUCHER.percent}% dengan ${CONFIG.VOUCHER.code}`, `Minimal belanja ${rupiah(CONFIG.VOUCHER.minSubtotal)}.`, 'Semua']
];
let slide = 0, ticker;

function priceHtml(p, v) {
  const s = S.catalog.settings, now = v ? priceOf(p, v, s) : minPrice(p, s);
  const was = Math.max(p.originalPrice || 0, p.price) + (v?.extra || 0);
  const varies = !v && new Set(p.variants.map(x => x.extra)).size > 1;
  return `<span class="price">${varies ? '<small>mulai </small>' : ''}${rupiah(now)}</span>${was > now ? ` <s>${rupiah(was)}</s>` : ''}`;
}
const stockHtml = n => n === 0 ? '<span class="badge bad">Habis</span>' : n <= 5 ? `<span class="badge warn">Sisa ${n}</span>` : `<span class="badge ok">Tersedia (${n})</span>`;
const ratingHtml = p => p.reviewCount ? `${icon('bintang', 'on')} ${p.rating.toFixed(1)} <small>(${p.reviewCount} review)</small>` : '<small>Belum ada review</small>';

function card(p) {
  const liked = S.wishlist.includes(p.id);
  return `<article class="card">
    <a href="#/produk/${p.id}">${img(p)}<h3>${esc(p.name)}</h3><p>${priceHtml(p)}</p><p class="meta">${stockHtml(stockOf(p))} ${ratingHtml(p)}</p></a>
    <button class="like ${liked ? 'on' : ''}" data-act="like" data-id="${p.id}" aria-pressed="${liked}" aria-label="Favorit ${esc(p.name)}">${icon('hati')}</button>
  </article>`;
}

function filtered() {
  const q = S.query.trim().toLowerCase(), st = S.catalog.settings;
  const list = S.catalog.products.filter(p => p.active && (S.category === 'Semua' || p.category === S.category)
    && (!q || `${p.name} ${p.category}`.toLowerCase().includes(q)));
  const by = { populer: (a, b) => b.sold - a.sold, terbaru: (a, b) => b.id - a.id, termurah: (a, b) => minPrice(a, st) - minPrice(b, st), rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount };
  return list.sort(by[S.sort]);
}

function renderGrid() {
  const grid = $('#grid');
  if (!grid) return;
  const list = filtered();
  $('#count').textContent = `${list.length} produk`;
  $$('#cats button').forEach(b => b.classList.toggle('active', b.dataset.value === S.category));
  $$('#sorts button').forEach(b => b.classList.toggle('active', b.dataset.value === S.sort));
  const noCatalog = !S.catalog.products.some(p => p.active);
  grid.className = list.length ? 'grid' : '';
  grid.innerHTML = list.length ? list.map(card).join('')
    : noCatalog ? emptyState('Belum ada produk', 'Toko belum menambahkan produk.')
    : emptyState('Produk tidak ditemukan', 'Coba kata kunci atau kategori lain.', '<button class="btn" data-act="reset">Reset filter</button>');
}

function tickFlash() {
  const el = $('#countdown');
  if (!el) return clearInterval(ticker);
  const left = Math.floor((new Date(S.catalog.settings.flashEndsAt) - Date.now()) / 1000);
  if (left <= 0) { clearInterval(ticker); return render(); } // harga kembali normal
  el.textContent = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map(n => String(n).padStart(2, '0')).join(':');
}

VIEWS[''] = () => {
  const flash = S.catalog.products.filter(p => p.active && inFlash(p, S.catalog.settings));
  const [title, text, cat] = SLIDES[slide];
  const cats = ['Semua', ...CONFIG.CATEGORIES.filter(c => S.catalog.products.some(p => p.active && p.category === c))];
  app().innerHTML = `
    <section class="hero"><div><h1>${title}</h1><p>${text}</p><button class="btn" data-act="hero" data-value="${cat}">Lihat koleksi</button></div>
      <div class="dots">${SLIDES.map((_, i) => `<button data-act="slide" data-value="${i}" class="${i === slide ? 'active' : ''}" aria-label="Banner ${i + 1}"></button>`).join('')}</div></section>
    ${flash.length ? `<section><div class="row"><h2>Flash sale</h2><span class="timer">Berakhir dalam <b id="countdown"></b></span></div><div class="grid">${flash.map(card).join('')}</div></section>` : ''}
    <section id="products">
      <div class="row"><h2>Katalog</h2><span class="muted" id="count"></span></div>
      <div class="chips" id="cats">${cats.map(c => `<button data-act="cat" data-value="${c}">${c}</button>`).join('')}</div>
      <div class="chips" id="sorts">${[['populer', 'Terpopuler'], ['terbaru', 'Terbaru'], ['termurah', 'Termurah'], ['rating', 'Rating']].map(([v, l]) => `<button data-act="sort" data-value="${v}">${l}</button>`).join('')}</div>
      <div id="grid"></div>
    </section>`;
  renderGrid();
  clearInterval(ticker);
  if (flash.length) { tickFlash(); ticker = setInterval(tickFlash, 1000); }
};
ACTIONS.cat = el => { S.category = el.dataset.value; renderGrid(); };
ACTIONS.sort = el => { S.sort = el.dataset.value; renderGrid(); };
ACTIONS.hero = el => { S.category = el.dataset.value; renderGrid(); $('#products').scrollIntoView({ behavior: 'smooth' }); };
ACTIONS.slide = el => { slide = +el.dataset.value; render(); };
ACTIONS.reset = () => { S.category = 'Semua'; S.query = ''; $('#search').value = ''; renderGrid(); };
ACTIONS.like = el => {
  const id = +el.dataset.id, had = S.wishlist.includes(id);
  S.wishlist = had ? S.wishlist.filter(x => x !== id) : [...S.wishlist, id];
  persist(); toast(had ? 'Dihapus dari favorit' : 'Disimpan ke favorit');
  $$(`.like[data-id="${id}"]`).forEach(b => { b.classList.toggle('on', !had); b.setAttribute('aria-pressed', !had); });
  if (route()[0] === 'favorit') render();
};

VIEWS.favorit = () => {
  const list = S.catalog.products.filter(p => p.active && S.wishlist.includes(p.id));
  app().innerHTML = `<h1>Favorit</h1>` + (list.length ? `<div class="grid">${list.map(card).join('')}</div>`
    : emptyState('Belum ada favorit', 'Ketuk ikon hati pada produk untuk menyimpannya.', '<a class="btn primary" href="#/">Lihat produk</a>'));
};

/* ---------- detail produk ---------- */
const D = { id: null, color: null, size: null, photo: 0, filter: 'semua', reviews: null };

const eligibleOrder = productId => S.orders.find(o => o.status === 'selesai' && o.items.some(i => i.productId === productId)
  && !S.reviewed.some(r => r.orderId === o.id && r.productId === productId));
const selected = p => p.variants.find(v => v.color === D.color && v.size === D.size);

VIEWS.produk = ([id]) => {
  const p = product(id);
  if (!p || !p.active) { app().innerHTML = emptyState('Produk tidak tersedia', 'Produk ini sudah tidak dijual.', '<a class="btn primary" href="#/">Lihat produk lain</a>'); return; }
  if (D.id !== p.id) {
    const first = p.variants.find(v => v.stock > 0) || p.variants[0];
    Object.assign(D, { id: p.id, color: first?.color, size: first?.size, photo: 0, filter: 'semua', reviews: null });
  }
  app().innerHTML = `<a class="back" href="#/">${icon('kiri')} Katalog</a><div class="pdp"><div id="gallery"></div><div id="buybox"></div></div>
    <section class="panel"><h2>Deskripsi</h2><p>${esc(p.description) || '-'}</p>
      <h2>Spesifikasi</h2><dl><dt>Bahan</dt><dd>${esc(p.material) || 'Belum diisi penjual'}</dd>
      <dt>Panduan ukuran</dt><dd class="pre">${esc(p.sizeGuide) || 'Belum diisi penjual'}</dd>
      <dt>Perawatan</dt><dd class="pre">${esc(p.care) || 'Belum diisi penjual'}</dd></dl></section>
    <section class="panel" id="reviews"></section>
    ${related(p)}`;
  renderGallery(p); renderBuybox(p); renderReviews(p); loadReviews(p);
};

function related(p) {
  const list = S.catalog.products.filter(x => x.active && x.id !== p.id)
    .sort((a, b) => (b.category === p.category) - (a.category === p.category) || b.sold - a.sold).slice(0, 4);
  return list.length ? `<section><h2>Produk terkait</h2><div class="grid">${list.map(card).join('')}</div></section>` : '';
}

function renderGallery(p) {
  // Jika penjual hanya punya 1 foto, tampilan kedua adalah perbesaran foto utama.
  const shots = [{ src: p.image, label: 'Utama' }, ...p.images.map((src, i) => ({ src, label: `Foto ${i + 2}` }))];
  if (!p.images.length) shots.push({ src: p.image, label: 'Detail', zoom: true });
  const cur = shots[D.photo] || shots[0];
  const pic = s => `<span class="img ${s.zoom ? 'zoom' : ''}" data-alt="${esc(s.label)}"><img src="${esc(s.src)}" alt="${esc(p.name)} - ${s.label}" onerror="this.remove()"></span>`;
  $('#gallery').innerHTML = `<div class="main-shot">${pic(cur)}</div><div class="thumbs">${shots.map((s, i) => `<button data-act="photo" data-value="${i}" class="${i === D.photo ? 'active' : ''}">${pic(s)}<small>${s.label}</small></button>`).join('')}</div>`;
}

function renderBuybox(p) {
  const v = selected(p), colors = [...new Map(p.variants.map(x => [x.color, x.hex]))], sizes = [...new Set(p.variants.map(x => x.size))];
  const inCart = S.cart.find(c => c.variantId === v?.id)?.qty || 0;
  const can = v && v.stock > inCart, order = eligibleOrder(p.id);
  $('#buybox').innerHTML = `<p class="muted">${esc(p.category)}</p><h1>${esc(p.name)}</h1>
    <p class="meta">${ratingHtml(p)} <small>· ${p.sold} terjual</small></p>
    <p class="big">${priceHtml(p, v)}</p>${inFlash(p, S.catalog.settings) ? '<p><span class="badge warn">Harga flash sale</span></p>' : ''}
    <p>${stockHtml(v ? v.stock : 0)}</p>
    <h3>Warna: ${esc(D.color || '-')}</h3><div class="chips">${colors.map(([c, hex]) => `<button data-act="color" data-value="${esc(c)}" class="${c === D.color ? 'active' : ''}"><i class="swatch" style="background:${esc(hex)}"></i>${esc(c)}</button>`).join('')}</div>
    <h3>Ukuran: ${esc(D.size || '-')}</h3><div class="chips">${sizes.map(s => {
      const x = p.variants.find(y => y.color === D.color && y.size === s);
      return `<button data-act="size" data-value="${esc(s)}" class="${s === D.size ? 'active' : ''} ${x?.stock ? '' : 'out'}" ${x ? '' : 'disabled'}>${esc(s)}</button>`;
    }).join('')}</div>
    ${v && inCart ? `<p class="muted">${inCart} sudah ada di keranjang.</p>` : ''}
    <div class="buy"><button class="btn" data-act="add" ${can ? '' : 'disabled'}>Tambah ke keranjang</button><button class="btn primary" data-act="buy" ${v?.stock ? '' : 'disabled'}>Beli sekarang</button></div>
    ${order ? `<p><a class="btn" href="#/review/${order.id}/${p.id}">Beri review</a></p>` : ''}`;
}
ACTIONS.photo = el => { D.photo = +el.dataset.value; renderGallery(product(D.id)); };
ACTIONS.color = el => {
  const p = product(D.id); D.color = el.dataset.value;
  if (!selected(p)) D.size = p.variants.find(v => v.color === D.color).size;
  renderBuybox(p);
};
ACTIONS.size = el => { D.size = el.dataset.value; renderBuybox(product(D.id)); };

function addToCart(p, v) {
  let item = S.cart.find(c => c.variantId === v.id);
  if (item && item.qty >= v.stock) return item;
  if (item) item.qty++;
  else S.cart.push(item = { productId: p.id, variantId: v.id, qty: 1, selected: true });
  item.selected = true;
  persist();
  return item;
}
ACTIONS.add = () => { const p = product(D.id); addToCart(p, selected(p)); toast('Ditambahkan ke keranjang'); renderBuybox(p); };
ACTIONS.buy = () => {
  const p = product(D.id), v = selected(p);
  if (!S.cart.some(c => c.variantId === v.id)) addToCart(p, v);
  S.cart.forEach(c => c.selected = c.variantId === v.id);
  persist(); go('#/checkout');
};

/* ---------- review di halaman produk ---------- */
async function loadReviews(p) {
  try { const list = await S.backend.reviews(p.id); if (D.id !== p.id) return; D.reviews = list; }
  catch (e) { console.error(e); D.reviews = { error: friendlyError(e) }; }
  if (route()[0] === 'produk') renderReviews(p);
}
const mediaHtml = list => list.length ? `<div class="media">${list.map(m => m.type === 'video'
  ? `<video src="${esc(m.url)}" controls preload="metadata" playsinline></video>`
  : `<button type="button" data-act="zoom" data-src="${esc(m.url)}" aria-label="Perbesar foto"><img src="${esc(m.url)}" alt="Foto dari pembeli"></button>`).join('')}</div>` : '';
ACTIONS.zoom = el => { $('#lightbox img').src = el.dataset.src; $('#lightbox').showModal(); };

function renderReviews(p) {
  const box = $('#reviews');
  if (!box) return;
  const all = D.reviews;
  if (!all) { box.innerHTML = '<h2>Review pembeli</h2><p class="muted">Memuat review…</p>'; return; }
  if (all.error) { box.innerHTML = `<h2>Review pembeli</h2><p>${esc(all.error)}</p><button class="btn" data-act="rereview">Coba lagi</button>`; return; }
  const order = eligibleOrder(p.id);
  const cta = order ? `<a class="btn" href="#/review/${order.id}/${p.id}">Beri review</a>` : '<small class="muted">Review hanya bisa ditulis pembeli setelah pesanannya selesai.</small>';
  if (!all.length) { box.innerHTML = `<h2>Review pembeli</h2><p>Belum ada review untuk produk ini.</p>${cta}`; return; }
  const avg = all.reduce((a, r) => a + r.rating, 0) / all.length;
  const tests = { semua: () => true, media: r => r.media.length, 5: r => r.rating === 5, 4: r => r.rating === 4, 3: r => r.rating === 3, 2: r => r.rating === 2, 1: r => r.rating === 1 };
  const list = all.filter(tests[D.filter]);
  const filters = ['semua', 'media', '5', '4', '3', '2', '1'];
  box.innerHTML = `<h2>Review pembeli</h2><div class="summary"><b>${avg.toFixed(1)}</b><div>${stars(avg)}<br><small>${all.length} review</small></div></div>
    <div class="chips">${filters.map(k => `<button data-act="rfilter" data-value="${k}" class="${D.filter === k ? 'active' : ''}">${k === 'semua' ? 'Semua' : k === 'media' ? 'Dengan foto/video' : k + ' bintang'} (${all.filter(tests[k]).length})</button>`).join('')}</div>
    ${list.length ? list.map(r => `<article class="review"><div class="row"><b>${esc(r.reviewer)}</b><small>${tanggal(r.createdAt)}</small></div>${stars(r.rating)}<p>${esc(r.comment)}</p>${mediaHtml(r.media)}</article>`).join('') : '<p class="muted">Tidak ada review pada filter ini.</p>'}
    ${cta}`;
}
ACTIONS.rfilter = el => { D.filter = el.dataset.value; renderReviews(product(D.id)); };
ACTIONS.rereview = () => { D.reviews = null; const p = product(D.id); renderReviews(p); loadReviews(p); };
