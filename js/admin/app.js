/* Panel admin. */
const PAGES = { beranda: ['Beranda', 'rumah'], pesanan: ['Pesanan', 'nota'], produk: ['Produk', 'kotak'], pelanggan: ['Pelanggan', 'orang'], review: ['Review', 'ulas'], laporan: ['Laporan', 'grafik'], pengaturan: ['Pengaturan', 'gigi'] };
const A = { backend: null, data: null, trend: 'harian', q: '', status: '', from: '', to: '', tab: 'penjualan', charts: [] };
const app = () => $('#app');
const page = () => PAGES[location.hash.slice(2)] ? location.hash.slice(2) : 'beranda';
const head = (title, action = '') => `<div class="head"><h1>${title}</h1>${action}</div>`;
const table = (headers, rows, empty) => rows.length
  ? `<div class="table"><table><thead><tr>${headers.map(h => `<th class="${h.startsWith('>') ? 'num' : ''}">${h.replace('>', '')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  : `<div class="table"><p class="state">${empty}</p></div>`;
const metric = (label, value, hint = '') => `<div class="metric"><small>${label}</small><b>${value}</b><small>${hint}</small></div>`;
const options = (list, cur) => list.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('');
const statusFilter = () => `<select data-change="status" aria-label="Status">${options([['', 'Semua status'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])], A.status)}</select>`;

function chart(id, type, labels, values, label, color = '#a93d28', money) {
  const el = document.getElementById(id);
  if (!window.Chart || !el) { el?.parentElement.replaceChildren('Grafik tidak bisa dimuat.'); return; }
  const horizontal = type === 'hbar';
  const value = v => money ? rupiah(v) : v;
  A.charts.push(new Chart(el, {
    type: horizontal ? 'bar' : type,
    data: { labels, datasets: [{ label, data: values, backgroundColor: color, borderColor: '#a93d28', borderWidth: type === 'line' ? 2 : 0, borderRadius: 2, maxBarThickness: 24 }] },
    options: {
      indexAxis: horizontal ? 'y' : 'x', maintainAspectRatio: false, animation: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${label}: ${value(horizontal ? c.parsed.x : c.parsed.y)}` } } },
      scales: { [horizontal ? 'x' : 'y']: { beginAtZero: true, grid: { color: '#eceae7' }, ticks: { precision: 0, callback: v => money ? (v / 1000).toLocaleString('id-ID') + ' rb' : v } }, [horizontal ? 'y' : 'x']: { grid: { display: false } } }
    }
  }));
}

const VIEWS = {
  beranda() {
    const { orders, products, reviews } = A.data, s = salesSummary(orders);
    const trend = salesTrend(orders, A.trend), top = productSales(orders, products).filter(p => p.sold).slice(0, 10);
    const visible = reviews.filter(r => !r.hidden);
    const ratings = products.map(p => ({ name: p.name, n: p.reviewCount, avg: p.rating })).filter(r => r.n).sort((a, b) => b.avg - a.avg || b.n - a.n);
    app().innerHTML = head('Beranda') + `<div class="metrics">${metric('Pendapatan', rupiah(s.revenue), 'semua waktu, tanpa ongkir')}${metric('Pesanan dibayar', s.count)}${metric('Perlu dikirim', orders.filter(o => o.status === 'dikemas').length)}${metric('Review tampil', visible.length)}</div>
      <div class="panel"><div class="row"><h2>Tren penjualan</h2><span class="seg">${['harian', 'mingguan'].map(m => `<button data-act="trend" data-value="${m}" class="${A.trend === m ? 'active' : ''}">${m === 'harian' ? '14 hari' : '8 minggu'}</button>`).join('')}</span></div>
        <div class="cols"><div><small>Pendapatan</small><div class="chart"><canvas id="c-rev" aria-label="Grafik pendapatan"></canvas></div></div><div><small>Jumlah pesanan</small><div class="chart"><canvas id="c-ord" aria-label="Grafik jumlah pesanan"></canvas></div></div></div></div>
      <div class="cols mb"><div class="panel"><h2>Produk terlaris</h2>${top.length ? '<div class="chart"><canvas id="c-top" aria-label="Produk terlaris"></canvas></div>' : '<p class="state">Belum ada penjualan.</p>'}</div>
        <div class="panel"><h2>Status pesanan</h2>${orders.length ? '<div class="chart"><canvas id="c-st" aria-label="Distribusi status"></canvas></div>' : '<p class="state">Belum ada pesanan.</p>'}</div></div>
      <h2>Rating produk</h2>${table(['Produk', '>Rata-rata', '>Jumlah review'], ratings.map(r => `<tr><td>${esc(r.name)}</td><td class="num">${icon('bintang', 'on')} ${r.avg.toFixed(1)}</td><td class="num">${r.n}</td></tr>`), 'Belum ada review.')}`;
    chart('c-rev', 'line', trend.map(t => t.label), trend.map(t => t.revenue), 'Pendapatan', '#a93d28', true);
    chart('c-ord', 'bar', trend.map(t => t.label), trend.map(t => t.count), 'Pesanan');
    if (top.length) chart('c-top', 'hbar', top.map(p => p.name), top.map(p => p.sold), 'Terjual');
    if (orders.length) chart('c-st', 'hbar', Object.values(STATUS).map(s => s.label), Object.keys(STATUS).map(k => orders.filter(o => o.status === k).length), 'Pesanan', ['#b7791f', '#8a5a00', '#1f5f99', '#1d7a46', '#b42318']);
  },

  pesanan() {
    app().innerHTML = head('Pesanan') + `<div class="filters"><input type="search" data-input="q" placeholder="Cari nomor atau nama" value="${esc(A.q)}">${statusFilter()}</div><div id="list"></div>`;
    renderList();
  },

  produk() {
    app().innerHTML = head('Produk', '<button class="btn primary" data-act="edit" data-id="0">Tambah produk</button>') + `<div class="filters"><input type="search" data-input="q" placeholder="Cari produk" value="${esc(A.q)}"></div><div id="list"></div>`;
    renderList();
  },

  pelanggan() {
    const map = new Map();
    A.data.orders.filter(o => PAID.includes(o.status)).forEach(o => {
      const c = map.get(o.userId) || { name: o.recipient.name, email: o.email || '-', count: 0, total: 0, last: o.createdAt };
      c.count++; c.total += o.total; map.set(o.userId, c);
    });
    app().innerHTML = head('Pelanggan') + table(['Nama', 'Email', '>Pesanan dibayar', '>Total belanja', 'Terakhir'], [...map.values()].sort((a, b) => b.total - a.total)
      .map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.email)}</td><td class="num">${c.count}</td><td class="num">${rupiah(c.total)}</td><td>${tanggal(c.last)}</td></tr>`), 'Belum ada pelanggan.');
  },

  review() {
    app().innerHTML = head('Review') + `<div class="filters"><select data-change="status" aria-label="Moderasi">${options([['', 'Semua'], ['tampil', 'Ditampilkan'], ['sembunyi', 'Disembunyikan']], A.status)}</select></div><div id="list"></div>`;
    renderList();
  },

  laporan() {
    const tabs = `<div class="filters"><span class="seg">${['penjualan', 'produk', 'review'].map(t => `<button data-act="tab" data-value="${t}" class="${A.tab === t ? 'active' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</span>
      <label>Dari <input type="date" data-change="from" value="${A.from}"></label><label>Sampai <input type="date" data-change="to" value="${A.to}"></label>${A.tab === 'penjualan' ? statusFilter() : ''}</div>`;
    app().innerHTML = head('Laporan', '<button class="btn primary" data-act="export">Ekspor CSV</button>') + tabs + '<div id="list"></div>';
    renderList();
  },

  pengaturan() {
    const s = A.data.settings, local = s.flashEndsAt ? new Date(new Date(s.flashEndsAt) - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '';
    app().innerHTML = head('Pengaturan') + `<form data-form="settings" class="panel form" style="max-width:520px">
      <label>Nama toko<input name="storeName" required maxlength="40" value="${esc(s.storeName)}"></label>
      <label>Flash sale berakhir<input type="datetime-local" name="flashEndsAt" value="${local}"><small>Kosongkan untuk mematikan flash sale.</small></label>
      <div class="two"><label>Ongkir (Rp)<input type="number" name="shippingCost" min="0" required value="${s.shippingCost}"></label><label>Gratis ongkir mulai (Rp)<input type="number" name="freeShippingMin" min="0" required value="${s.freeShippingMin}"></label></div>
      <button class="btn primary" type="submit">Simpan</button></form>`;
  }
};

/* Daftar yang difilter dirender terpisah supaya kotak cari tidak kehilangan fokus. */
const rangedOrders = () => A.data.orders.filter(o => inRange(o, A.from, A.to));
const reportOrders = () => rangedOrders().filter(o => !A.status || o.status === A.status);
const rangedReviews = () => A.data.reviews.filter(r => inRange(r, A.from, A.to));
const productName = id => A.data.products.find(p => p.id === id)?.name || 'Produk dihapus';
const orderRow = o => `<tr><td>${orderNo(o.id)}</td><td>${esc(o.recipient.name)}</td><td>${tanggal(o.createdAt, true)}</td><td>${badge(o.status)}</td><td class="num">${rupiah(o.total)}</td><td><button class="link" data-act="order" data-id="${o.id}">Detail</button></td></tr>`;
const ORDER_COLS = ['Pesanan', 'Penerima', 'Waktu', 'Status', '>Total', ''];
const reviewRow = r => `<tr><td>${esc(productName(r.productId))}</td><td>${esc(r.reviewer)}</td><td>${icon('bintang', 'on')} ${r.rating}</td><td>${r.media.filter(m => m.type === 'image').length} foto, ${r.media.filter(m => m.type === 'video').length} video</td><td>${tanggal(r.createdAt)}</td><td><span class="badge ${r.hidden ? 'bad' : 'ok'}">${r.hidden ? 'Disembunyikan' : 'Ditampilkan'}</span></td><td><button class="link" data-act="review" data-id="${r.id}">Detail</button></td></tr>`;
const REVIEW_COLS = ['Produk', 'Pembeli', 'Rating', 'Lampiran', 'Tanggal', 'Moderasi', ''];

function renderList() {
  const el = $('#list'); if (!el) return;
  const q = A.q.toLowerCase(), p = page();
  if (p === 'pesanan') el.innerHTML = table(ORDER_COLS, A.data.orders.filter(o => (!A.status || o.status === A.status) && `${orderNo(o.id)} ${o.recipient.name}`.toLowerCase().includes(q)).map(orderRow), 'Tidak ada pesanan.');
  if (p === 'review') el.innerHTML = table(REVIEW_COLS, A.data.reviews.filter(r => !A.status || r.hidden === (A.status === 'sembunyi')).map(reviewRow), 'Belum ada review.');
  if (p === 'produk') el.innerHTML = table(['Produk', 'Status', '>Stok', '>Harga', ''], A.data.products.filter(x => x.name.toLowerCase().includes(q)).map(x => `<tr><td>${esc(x.name)}<br><small>${esc(x.category)}</small></td><td><span class="badge ${!x.active ? 'bad' : stockOf(x) ? 'ok' : 'warn'}">${!x.active ? 'Nonaktif' : stockOf(x) ? 'Aktif' : 'Habis'}</span></td><td class="num">${stockOf(x)}</td><td class="num">${rupiah(priceOf(x, null, A.data.settings))}</td><td><button class="link" data-act="edit" data-id="${x.id}">Edit</button></td></tr>`), 'Belum ada produk.');
  if (p !== 'laporan') return;
  if (A.tab === 'penjualan') {
    const s = salesSummary(rangedOrders());
    el.innerHTML = `<div class="metrics">${metric('Total pendapatan', rupiah(s.revenue), 'pesanan dibayar, tanpa ongkir')}${metric('Jumlah pesanan', s.count, 'sudah dibayar')}${metric('Nilai rata-rata', rupiah(s.average))}</div><h2>Daftar pesanan</h2>${table(ORDER_COLS, reportOrders().map(orderRow), 'Tidak ada pesanan pada filter ini.')}`;
  } else if (A.tab === 'produk') {
    el.innerHTML = table(['Produk', '>Terjual', '>Stok tersisa', '>Pendapatan (sebelum diskon)'], productSales(rangedOrders(), A.data.products).map(r => `<tr><td>${esc(r.name)}</td><td class="num">${r.sold}</td><td class="num">${r.stock}</td><td class="num">${rupiah(r.revenue)}</td></tr>`), 'Belum ada produk.');
  } else el.innerHTML = table(REVIEW_COLS, rangedReviews().map(reviewRow), 'Tidak ada review pada rentang ini.');
}

function render() {
  A.charts.forEach(c => c.destroy()); A.charts = [];
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, [label, ic]]) => `<a href="#/${k}" class="${k === page() ? 'active' : ''}">${icon(ic)} ${label}</a>`).join('');
  if (A.data) VIEWS[page()]();
}

async function load() {
  try { A.data = await A.backend.adminData(); render(); }
  catch (e) { console.error(e); app().innerHTML = `<div class="state"><p>${esc(friendlyError(e))}</p><button class="btn" data-act="retry">Coba lagi</button></div>`; }
}

/* ---------- panel samping ---------- */
const drawer = () => $('#drawer');
function openDrawer(html) {
  drawer().innerHTML = `<div class="row"><span></span><button class="link" data-act="close">Tutup</button></div>${html}`;
  if (!drawer().open) drawer().showModal();
}
function showOrder(id) {
  const o = A.data.orders.find(x => x.id === id), next = ADMIN_NEXT[o.status] || [];
  const LABEL = { dikemas: 'Tandai sudah dibayar', dikirim: 'Kirim pesanan', batal: 'Batalkan pesanan' };
  openDrawer(`<h1>${orderNo(o.id)}</h1><p>${badge(o.status)}</p>
    ${o.items.map(i => `<div class="row item"><span>${esc(i.name)}<br><small>${esc(i.color)}, ${esc(i.size)} × ${i.qty}</small></span><span>${rupiah(i.price * i.qty)}</span></div>`).join('')}
    <p>Diskon ${rupiah(o.discount)} · Ongkir ${rupiah(o.shipping)}<br><b>Total ${rupiah(o.total)}</b></p>
    <h3>Penerima</h3><p>${esc(o.recipient.name)}<br>${esc(o.recipient.phone)}<br>${esc(o.recipient.address)} ${esc(o.recipient.city || '')} ${esc(o.recipient.postal || '')}<br>${esc(o.email || '')}</p>
    <p>Pembayaran: ${esc(o.payment)}</p>
    <h3>Riwayat</h3>${o.history.map(h => `<p>${STATUS[h.status].label}<br><small>${tanggal(h.at, true)}</small></p>`).join('')}
    ${next.map((s, i) => `<button class="btn ${i === 0 && s !== 'batal' ? 'primary' : ''}" data-act="setstatus" data-id="${o.id}" data-value="${s}">${LABEL[s]}</button> `).join('')}
    ${o.status === 'dikirim' ? '<p class="muted">Menunggu pembeli menekan "Pesanan diterima".</p>' : ''}`);
}
function showReview(id) {
  const r = A.data.reviews.find(x => x.id === id);
  openDrawer(`<h1>${esc(productName(r.productId))}</h1><p>${esc(r.reviewer)} · ${tanggal(r.createdAt, true)}<br>${stars(r.rating)}</p><p>${esc(r.comment)}</p>
    <div class="media">${r.media.map(m => m.type === 'video' ? `<video src="${esc(m.url)}" controls playsinline></video>` : `<a href="${esc(m.url)}" target="_blank" rel="noopener"><img src="${esc(m.url)}" alt="Foto review"></a>`).join('')}</div>
    <p><span class="badge ${r.hidden ? 'bad' : 'ok'}">${r.hidden ? 'Disembunyikan' : 'Ditampilkan'}</span></p>
    <button class="btn primary" data-act="moderate" data-id="${r.id}">${r.hidden ? 'Tampilkan lagi' : 'Sembunyikan'}</button>
    <details class="more"><summary class="btn">Lainnya</summary><div><button class="link" data-act="delreview" data-id="${r.id}">Hapus permanen</button></div></details>`);
}
const variantRow = (v = { color: '', hex: '#888888', size: '', stock: 0, extra: 0 }) => `<div class="variants" data-vid="${v.id || ''}">
  <input name="color" placeholder="Warna" value="${esc(v.color)}" required><input name="hex" type="color" value="${esc(v.hex)}" aria-label="Kode warna"><input name="size" placeholder="Ukuran" value="${esc(v.size)}" required>
  <input name="stock" type="number" min="0" step="1" value="${v.stock}" aria-label="Stok" required><input name="extra" type="number" step="1" value="${v.extra}" aria-label="Tambahan harga" required><button type="button" class="link" data-act="delvariant">Hapus</button></div>`;
function showProduct(id) {
  const p = A.data.products.find(x => x.id === id) || { category: 'Pria', active: true, images: [], variants: [undefined] };
  const f = (name, label, value, attrs = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const t = (name, label, value) => `<label>${label}<textarea name="${name}" rows="3">${esc(value)}</textarea></label>`;
  openDrawer(`<h1>${id ? 'Edit produk' : 'Tambah produk'}</h1><form data-form="product" data-id="${id}" class="form">
    ${f('name', 'Nama', p.name, 'required maxlength="70"')}
    <label>Kategori<select name="category">${CONFIG.CATEGORIES.map(c => `<option ${c === p.category ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div class="two">${f('price', 'Harga (Rp)', p.price, 'type="number" min="0" required')}${f('originalPrice', 'Harga coret (opsional)', p.originalPrice, 'type="number" min="0"')}</div>
    <div class="two">${f('flashPrice', 'Harga flash sale (opsional)', p.flashPrice, 'type="number" min="0"')}<label>Ikut flash sale<select name="flashSale">${options([['', 'Tidak'], ['1', 'Ya']], p.flashSale ? '1' : '')}</select></label></div>
    <label>Status<select name="active">${options([['1', 'Aktif'], ['', 'Nonaktif']], p.active ? '1' : '')}</select></label>
    ${f('image', 'URL foto utama (https)', p.image, 'type="url" required pattern="https://.*"')}
    ${t('images', 'URL foto tambahan, satu per baris', p.images.join('\n'))}
    ${t('description', 'Deskripsi', p.description)}${f('material', 'Bahan', p.material)}${t('sizeGuide', 'Panduan ukuran', p.sizeGuide)}${t('care', 'Perawatan', p.care)}
    <h3>Varian</h3><small>Warna, kode warna, ukuran, stok, tambahan harga (Rp)</small>
    <div id="variants">${p.variants.map(variantRow).join('')}</div>
    <p><button type="button" class="link" data-act="addvariant">Tambah varian</button></p>
    <button class="btn primary" type="submit">Simpan</button>
    ${id ? '<details class="more"><summary class="btn">Lainnya</summary><div><button type="button" class="link" data-act="delproduct" data-id="' + id + '">Hapus produk</button></div></details>' : ''}
  </form>`);
}

async function mutate(fn, message) {
  try { await fn(); toast(message); drawer().close(); await load(); }
  catch (e) { console.error(e); toast(friendlyError(e)); }
}

const ACTIONS = {
  menu: () => $('#side').classList.toggle('open'),
  retry: () => A.backend ? load() : location.reload(),
  close: () => drawer().close(),
  logout: async () => { await A.backend.signOut(); location.href = A.backend.demo ? 'index.html' : 'index.html#/masuk'; },
  trend: el => { A.trend = el.dataset.value; render(); },
  tab: el => { A.tab = el.dataset.value; A.status = ''; render(); },
  order: el => showOrder(+el.dataset.id),
  review: el => showReview(+el.dataset.id),
  edit: el => showProduct(+el.dataset.id),
  addvariant: () => $('#variants').insertAdjacentHTML('beforeend', variantRow()),
  delvariant: el => el.parentElement.remove(),
  setstatus: el => { if (el.dataset.value !== 'batal' || confirm('Batalkan pesanan ini? Stok dikembalikan.')) mutate(() => A.backend.adminStatus(+el.dataset.id, el.dataset.value), 'Status diperbarui'); },
  moderate: el => { const r = A.data.reviews.find(x => x.id === +el.dataset.id); mutate(() => A.backend.moderate(r.id, !r.hidden), r.hidden ? 'Review ditampilkan' : 'Review disembunyikan'); },
  delreview: el => { if (confirm('Hapus review beserta foto/videonya?')) mutate(() => A.backend.deleteReview(+el.dataset.id), 'Review dihapus'); },
  delproduct: el => { if (confirm('Hapus produk ini?')) mutate(() => A.backend.deleteProduct(+el.dataset.id), 'Produk dihapus'); },
  export() {
    const rows = A.tab === 'penjualan'
      ? [['Nomor', 'Waktu', 'Penerima', 'Status', 'Pembayaran', 'Diskon', 'Ongkir', 'Total'], ...reportOrders().map(o => [orderNo(o.id), tanggal(o.createdAt, true), o.recipient.name, STATUS[o.status].label, o.payment, o.discount, o.shipping, o.total])]
      : A.tab === 'produk'
        ? [['Produk', 'Terjual', 'Stok tersisa', 'Pendapatan'], ...productSales(rangedOrders(), A.data.products).map(r => [r.name, r.sold, r.stock, r.revenue])]
        : [['Produk', 'Pembeli', 'Rating', 'Komentar', 'Tanggal', 'Moderasi', 'Lampiran'], ...rangedReviews().map(r => [productName(r.productId), r.reviewer, r.rating, r.comment, tanggal(r.createdAt), r.hidden ? 'Disembunyikan' : 'Ditampilkan', r.media.map(m => m.url).join(' ')])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' }));
    a.download = `kala-${A.tab}-${dayKey(new Date())}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
};

const FORMS = {
  settings: form => {
    const d = Object.fromEntries(new FormData(form));
    return mutate(() => A.backend.saveSettings({ storeName: d.storeName.trim(), flashEndsAt: d.flashEndsAt ? new Date(d.flashEndsAt).toISOString() : null, shippingCost: +d.shippingCost, freeShippingMin: +d.freeShippingMin }), 'Pengaturan disimpan');
  },
  product: form => {
    const d = Object.fromEntries([...new FormData(form)].filter(([k]) => !['color', 'hex', 'size', 'stock', 'extra'].includes(k)));
    const variants = $$('.variants', form).map(row => {
      const v = n => $(`[name=${n}]`, row).value.trim();
      return { id: +row.dataset.vid || null, color: v('color'), hex: v('hex'), size: v('size'), stock: +v('stock'), extra: +v('extra') };
    });
    if (!variants.length) return toast('Tambahkan minimal satu varian.');
    if (new Set(variants.map(v => `${v.color}|${v.size}`.toLowerCase())).size !== variants.length) return toast('Ada varian warna dan ukuran yang ganda.');
    if (variants.some(v => !Number.isInteger(v.stock) || v.stock < 0 || +d.price + v.extra < 0 || (d.flashPrice && +d.flashPrice + v.extra < 0))) return toast('Stok atau harga varian tidak valid.');
    const images = d.images.split('\n').map(s => s.trim()).filter(Boolean);
    if (images.some(u => !u.startsWith('https://'))) return toast('Foto tambahan harus URL https.');
    const id = +form.dataset.id, old = A.data.products.find(p => p.id === id);
    return mutate(() => A.backend.saveProduct({
      ...(old && { sold: old.sold, isNew: old.isNew }), id: id || null, name: d.name.trim(), category: d.category, price: +d.price,
      originalPrice: d.originalPrice ? +d.originalPrice : null, flashPrice: d.flashPrice ? +d.flashPrice : null, flashSale: !!d.flashSale, active: !!d.active,
      image: d.image.trim(), images, description: d.description.trim(), material: d.material.trim(), sizeGuide: d.sizeGuide.trim(), care: d.care.trim(), variants
    }), 'Produk disimpan');
  }
};

(async () => {
  $('.menu').innerHTML = icon('menu');
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) ACTIONS[el.dataset.act]?.(el); });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-form]'); if (!form) return;
    e.preventDefault();
    const btn = $('[type=submit]', form); btn.disabled = true;
    await FORMS[form.dataset.form](form);
    btn.disabled = false;
  });
  document.addEventListener('input', e => { if (e.target.dataset.input) { A.q = e.target.value; renderList(); } });
  document.addEventListener('change', e => {
    const k = e.target.dataset.change; if (!k) return;
    A[k] = e.target.value;
    renderList();
  });
  addEventListener('hashchange', () => { A.q = A.status = ''; $('#side').classList.remove('open'); render(); });
  addEventListener('offline', () => toast('Koneksi internet terputus.'));
  addEventListener('online', () => A.data && load());
  try {
    A.backend = createBackend();
    if (A.backend.demo) $('#notice-bar').innerHTML = demoBanner();
    await A.backend.init(() => { clearTimeout(A.timer); A.timer = setTimeout(() => !drawer().open && page() !== 'pengaturan' && load(), 300); });
    if (!await A.backend.user() && !A.backend.demo) { app().innerHTML = '<div class="state"><p>Masuk dengan akun admin untuk membuka panel.</p><a class="btn primary" href="index.html#/masuk">Masuk</a></div>'; return; }
    if (!await A.backend.isAdmin()) { app().innerHTML = '<div class="state"><p>Akun ini bukan admin. Tambahkan lewat SQL (lihat bagian akhir supabase/setup.sql).</p><button class="btn" data-act="logout">Ganti akun</button></div>'; return; }
    render(); await load();
  } catch (e) { console.error(e); app().innerHTML = `<div class="state"><p>${esc(friendlyError(e))}</p><button class="btn" data-act="retry">Coba lagi</button> <a class="btn" href="?demo=1">Mode demo</a></div>`; }
})();
