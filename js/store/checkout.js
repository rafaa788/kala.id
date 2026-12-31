/* Keranjang, checkout, pesanan berhasil, riwayat, pelacakan, dan form review. */
const chosen = () => cartLines(S.cart, S.catalog).filter(l => l.selected && !l.missing);
const summaryRows = t => `<dl class="sum"><dt>Subtotal</dt><dd>${rupiah(t.subtotal)}</dd>
  ${t.discount ? `<dt>Diskon</dt><dd>-${rupiah(t.discount)}</dd>` : ''}
  <dt>Ongkir</dt><dd>${t.shipping ? rupiah(t.shipping) : 'Gratis'}</dd><dt class="total">Total</dt><dd class="total">${rupiah(t.total)}</dd></dl>`;

VIEWS.keranjang = () => {
  if (!S.cart.length) { app().innerHTML = '<h1>Keranjang</h1>' + emptyState('Keranjang kosong', 'Produk yang kamu tambahkan muncul di sini.', '<a class="btn primary" href="#/">Mulai belanja</a>'); return; }
  const lines = cartLines(S.cart, S.catalog), picked = chosen(), t = totals(picked, S.voucher, S.catalog.settings);
  const blocked = !picked.length || picked.some(l => l.over);
  app().innerHTML = `<h1>Keranjang</h1><div class="split"><div>
    <div class="row"><label class="check"><input type="checkbox" data-act="all" ${lines.every(l => l.selected || l.missing) ? 'checked' : ''}> Pilih semua</label><button class="link" data-act="clear">Hapus semua</button></div>
    ${lines.map(l => l.missing ? `<div class="line"><div class="grow"><b>Produk tidak tersedia lagi</b></div><button class="link" data-act="remove" data-i="${l.index}">Hapus</button></div>` : `
    <div class="line">
      <input type="checkbox" data-act="pick" data-i="${l.index}" ${l.selected ? 'checked' : ''} aria-label="Pilih ${esc(l.p.name)}">
      <a href="#/produk/${l.p.id}">${img(l.p, 'sm')}</a>
      <div class="grow"><b>${esc(l.p.name)}</b><small>${esc(l.v.color)}, ${esc(l.v.size)} · ${rupiah(l.price)}</small>
        ${l.over ? `<span class="badge bad">${l.v.stock ? `Stok tinggal ${l.v.stock}` : 'Stok habis'}</span>` : ''}
        <div class="qty"><button data-act="qty" data-i="${l.index}" data-d="-1" aria-label="Kurangi" ${l.qty <= 1 ? 'disabled' : ''}>−</button><span>${l.qty}</span><button data-act="qty" data-i="${l.index}" data-d="1" aria-label="Tambah" ${l.qty >= l.v.stock ? 'disabled' : ''}>+</button></div></div>
      <div class="end"><b>${rupiah(l.subtotal)}</b><button class="link" data-act="remove" data-i="${l.index}">Hapus</button></div>
    </div>`).join('')}
  </div><aside class="panel">
    <form data-form="voucher" class="inline"><input name="code" placeholder="Kode voucher" value="${esc(S.voucher || '')}" aria-label="Kode voucher"><button class="btn" type="submit">Pakai</button></form>
    <small class="muted">${S.voucher ? (t.discount ? `${S.voucher} dipakai.` : `${S.voucher} berlaku mulai ${rupiah(CONFIG.VOUCHER.minSubtotal)}.`) : `${CONFIG.VOUCHER.code}: diskon ${CONFIG.VOUCHER.percent}%.`}</small>
    ${summaryRows(t)}
    <button class="btn primary block" data-act="checkout" ${blocked ? 'disabled' : ''}>Checkout (${picked.reduce((a, l) => a + l.qty, 0)})</button>
  </aside></div>`;
};
const changed = () => { persist(); render(); };
ACTIONS.pick = el => { S.cart[el.dataset.i].selected = !S.cart[el.dataset.i].selected; setTimeout(changed); };
ACTIONS.all = () => { const on = !S.cart.every(c => c.selected); S.cart.forEach(c => c.selected = on); setTimeout(changed); };
ACTIONS.qty = el => {
  const l = cartLines(S.cart, S.catalog)[el.dataset.i];
  S.cart[el.dataset.i].qty = Math.max(1, Math.min(l.v.stock, l.qty + +el.dataset.d)); changed();
};
ACTIONS.remove = el => { S.cart.splice(+el.dataset.i, 1); changed(); toast('Item dihapus'); };
ACTIONS.clear = () => { if (confirm('Kosongkan keranjang?')) { S.cart = []; S.voucher = null; changed(); } };
ACTIONS.checkout = () => go('#/checkout');
FORMS.voucher = form => {
  const code = form.code.value.trim().toUpperCase();
  S.voucher = code === CONFIG.VOUCHER.code ? code : null;
  if (code && !S.voucher) toast('Kode voucher tidak dikenal'); 
  render();
};

const field = (name, label, value, attrs = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}><em data-err="${name}"></em></label>`;

VIEWS.checkout = () => {
  if (!S.user) return needLogin('Masuk untuk menyelesaikan pesanan. Keranjangmu tetap tersimpan.');
  const lines = chosen();
  if (!lines.length) return go('#/keranjang');
  const r = S.profile, t = totals(lines, S.voucher, S.catalog.settings);
  app().innerHTML = `<a class="back" href="#/keranjang">${icon('kiri')} Keranjang</a><h1>Checkout</h1>
  <form data-form="checkout" class="split" novalidate><div class="panel form">
    <h2>Penerima</h2>
    ${field('name', 'Nama penerima', r.name, 'autocomplete="name"')}
    ${field('phone', 'Nomor HP', r.phone, 'type="tel" autocomplete="tel" placeholder="081234567890"')}
    <label>Alamat lengkap<textarea name="address" rows="3" placeholder="Jalan, nomor, RT/RW, kecamatan">${esc(r.address)}</textarea><em data-err="address"></em></label>
    <div class="two">${field('city', 'Kota / kabupaten', r.city)}${field('postal', 'Kode pos', r.postal, 'inputmode="numeric" maxlength="5"')}</div>
    <label>Metode pembayaran<select name="payment">${CONFIG.PAYMENTS.map(m => `<option ${m === r.payment ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <small class="muted">Pembayaran masih simulasi. Tidak ada uang yang ditarik.</small>
  </div><aside class="panel"><h2>Ringkasan pesanan</h2>
    ${lines.map(l => `<div class="row item"><span>${esc(l.p.name)}<small>${esc(l.v.color)}, ${esc(l.v.size)} × ${l.qty}</small></span><b>${rupiah(l.subtotal)}</b></div>`).join('')}
    ${summaryRows(t)}<button class="btn primary block" type="submit">Buat pesanan</button></aside></form>`;
};
FORMS.checkout = async form => {
  const data = Object.fromEntries(new FormData(form));
  const { payment, ...recipient } = data;
  Object.keys(recipient).forEach(k => recipient[k] = recipient[k].trim());
  const errors = validateRecipient(recipient);
  $$('[data-err]', form).forEach(el => el.textContent = errors[el.dataset.err] || '');
  if (Object.keys(errors).length) { $(`[name=${Object.keys(errors)[0]}]`, form).focus(); return; }
  const lines = chosen();
  await saveQueue;
  const order = await S.backend.checkout({ items: lines.map(l => ({ productId: l.p.id, variantId: l.v.id, qty: l.qty })), voucher: S.voucher, recipient, payment });
  const bought = new Set(lines.map(l => l.variantId));
  S.cart = S.cart.filter(c => !bought.has(c.variantId)); S.voucher = null; persist(); await saveQueue;
  try { await S.backend.saveProfile({ ...S.profile, ...recipient, name: S.profile.name, payment }); } catch (e) { console.warn(e); }
  S.orders.unshift(order);
  try { await reload(); } catch (e) { console.warn(e); }
  location.replace('#/sukses/' + order.id);
};

const findOrder = id => S.orders.find(o => o.id === Number(id));
function orderBody(o) {
  return `${o.items.map(i => {
    const done = S.reviewed.some(r => r.orderId === o.id && r.productId === i.productId);
    return `<div class="row item"><span><a href="#/produk/${i.productId}">${esc(i.name)}</a><small>${esc(i.color)}, ${esc(i.size)} × ${i.qty} · ${rupiah(i.price)}</small></span>
      <span class="end"><b>${rupiah(i.price * i.qty)}</b>${o.status === 'selesai' ? (done ? '<span class="badge ok">Sudah direview</span>' : `<a class="btn sm" href="#/review/${o.id}/${i.productId}">Beri review</a>`) : ''}</span></div>`;
  }).join('')}
  ${summaryRows(o)}
  <h3>Dikirim ke</h3><p>${esc(o.recipient.name)} · ${esc(o.recipient.phone)}<br>${esc(o.recipient.address)} ${esc(o.recipient.city || '')} ${esc(o.recipient.postal || '')}</p>
  <p>Pembayaran: ${esc(o.payment)}</p>`;
}
const orderButtons = o => o.status === 'belum_bayar'
  ? `<button class="btn primary" data-act="order" data-id="${o.id}" data-value="bayar">Bayar (simulasi)</button> <button class="btn" data-act="order" data-id="${o.id}" data-value="batal">Batalkan pesanan</button>`
  : o.status === 'dikirim' ? `<button class="btn primary" data-act="order" data-id="${o.id}" data-value="terima">Pesanan diterima</button>` : '';

VIEWS.sukses = ([id]) => {
  if (!S.user) return needLogin('Masuk untuk melihat pesanan.');
  const o = findOrder(id);
  if (!o) { app().innerHTML = emptyState('Pesanan tidak ditemukan', 'Nomor pesanan ini tidak ada di akunmu.', '<a class="btn" href="#/pesanan">Riwayat pesanan</a>'); return; }
  app().innerHTML = `<div class="panel narrow"><p class="done">${icon('cek')}</p><h1>Pesanan berhasil dibuat</h1>
    <p>Nomor pesanan <b>${orderNo(o.id)}</b><br>${tanggal(o.createdAt, true)} · ${badge(o.status)}</p>${orderBody(o)}
    <p><a class="btn primary" href="#/pesanan/${o.id}">Lacak pesanan</a> <a class="btn" href="#/">Belanja lagi</a></p></div>`;
};

let orderFilter = 'semua';
VIEWS.pesanan = ([id]) => {
  if (!S.user) return needLogin('Masuk untuk melihat riwayat pesanan.');
  if (id) {
    const o = findOrder(id);
    if (!o) { app().innerHTML = emptyState('Pesanan tidak ditemukan', 'Nomor pesanan ini tidak ada di akunmu.', '<a class="btn" href="#/pesanan">Riwayat pesanan</a>'); return; }
    const steps = o.status === 'batal' ? ['belum_bayar', 'batal'] : ['belum_bayar', 'dikemas', 'dikirim', 'selesai'];
    app().innerHTML = `<a class="back" href="#/pesanan">${icon('kiri')} Semua pesanan</a><div class="panel narrow">
      <div class="row"><h1>${orderNo(o.id)}</h1>${badge(o.status)}</div>
      <ol class="track">${steps.map(s => { const h = o.history.find(x => x.status === s); return `<li class="${h || steps.indexOf(s) < steps.indexOf(o.status) ? 'done' : ''}">${STATUS[s].label}<small>${h ? tanggal(h.at, true) : ''}</small></li>`; }).join('')}</ol>
      ${orderBody(o)}<p>${orderButtons(o)}</p></div>`;
    return;
  }
  const list = S.orders.filter(o => orderFilter === 'semua' || o.status === orderFilter);
  app().innerHTML = `<h1>Pesanan saya</h1><div class="chips">${[['semua', 'Semua'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button data-act="ofilter" data-value="${k}" class="${k === orderFilter ? 'active' : ''}">${l}</button>`).join('')}</div>
    ${list.length ? list.map(o => `<article class="panel"><div class="row"><a href="#/pesanan/${o.id}"><b>${orderNo(o.id)}</b></a>${badge(o.status)}</div><small class="muted">${tanggal(o.createdAt, true)}</small>
      ${o.items.map(i => `<div class="row item"><span>${esc(i.name)} × ${i.qty}</span>${o.status === 'selesai' ? (S.reviewed.some(r => r.orderId === o.id && r.productId === i.productId) ? '<span class="badge ok">Sudah direview</span>' : `<a class="btn sm" href="#/review/${o.id}/${i.productId}">Beri review</a>`) : ''}</div>`).join('')}
      <div class="row"><b>Total ${rupiah(o.total)}</b><a href="#/pesanan/${o.id}">Lihat detail</a></div></article>`).join('')
    : emptyState('Belum ada pesanan', orderFilter === 'semua' ? 'Pesananmu akan muncul di sini.' : 'Tidak ada pesanan dengan status ini.', '<a class="btn" href="#/">Lihat produk</a>')}`;
};
ACTIONS.ofilter = el => { orderFilter = el.dataset.value; render(); };
ACTIONS.order = async el => {
  const action = el.dataset.value;
  if (action === 'batal' && !confirm('Batalkan pesanan ini?')) return;
  el.disabled = true;
  try { await S.backend.orderAction(+el.dataset.id, action); await reload(); render(); toast('Status pesanan diperbarui'); }
  catch (e) { el.disabled = false; toast(friendlyError(e)); }
};

/* ---------- form review ---------- */
const R = { key: '', files: [] };
VIEWS.review = ([orderId, productId]) => {
  if (!S.user) return needLogin('Masuk untuk menulis review.');
  const o = findOrder(orderId), item = o?.items.find(i => i.productId === Number(productId));
  if (!item || o.status !== 'selesai') { app().innerHTML = emptyState('Belum bisa direview', 'Review hanya untuk produk dari pesanan yang sudah selesai.', '<a class="btn" href="#/pesanan">Riwayat pesanan</a>'); return; }
  if (S.reviewed.some(r => r.orderId === o.id && r.productId === item.productId)) { app().innerHTML = emptyState('Sudah direview', 'Kamu sudah memberi review untuk produk ini.', `<a class="btn" href="#/produk/${item.productId}">Lihat review</a>`); return; }
  const key = orderId + ':' + productId;
  if (R.key !== key) Object.assign(R, { key, files: [] });
  const c = CONFIG.REVIEW;
  app().innerHTML = `<a class="back" href="#/pesanan/${o.id}">${icon('kiri')} ${orderNo(o.id)}</a>
  <form data-form="review" data-order="${o.id}" data-product="${item.productId}" class="panel form narrow" novalidate>
    <h1>Review ${esc(item.name)}</h1>
    <fieldset class="rate"><legend>Rating (wajib)</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="rating" value="${n}"><span>${icon('bintang')}</span><small>${n}</small></label>`).join('')}</fieldset>
    <label>Komentar (minimal ${c.minComment} karakter)<textarea name="comment" rows="4" maxlength="500" placeholder="Bagaimana bahan, ukuran, dan warnanya?"></textarea></label>
    <label>Foto (maks ${c.maxPhotos}, JPG/PNG, ${c.maxPhotoMB} MB per foto)<input type="file" data-kind="image" accept="image/jpeg,image/png" multiple></label>
    <label>Video (maks 1, MP4, ${c.maxVideoMB} MB, ${c.maxVideoSeconds} detik)<input type="file" data-kind="video" accept="video/mp4"></label>
    <div id="previews" class="media"></div>
    <button class="btn primary" type="submit">Kirim review</button>
  </form>`;
  $$('input[type=file]').forEach(input => input.addEventListener('change', async () => {
    const kind = input.dataset.kind;
    for (const file of [...input.files]) {
      const error = await checkMedia(file, kind, R.files.filter(f => f.file.type.startsWith(kind)).length);
      if (error) toast(error); else R.files.push({ file, url: URL.createObjectURL(file) });
    }
    input.value = ''; renderPreviews();
  }));
  renderPreviews();
};
function renderPreviews() {
  const box = $('#previews');
  if (box) box.innerHTML = R.files.map((f, i) => `<figure>${f.file.type.startsWith('video') ? `<video src="${f.url}" controls playsinline></video>` : `<img src="${f.url}" alt="Pratinjau">`}<button type="button" class="link" data-act="unfile" data-value="${i}">Hapus</button></figure>`).join('');
}
ACTIONS.unfile = el => { URL.revokeObjectURL(R.files.splice(+el.dataset.value, 1)[0].url); renderPreviews(); };
FORMS.review = async form => {
  const rating = Number(new FormData(form).get('rating')), comment = form.comment.value.trim();
  if (!rating) return toast('Pilih rating bintang dulu.');
  if (comment.length < CONFIG.REVIEW.minComment) return toast(`Komentar minimal ${CONFIG.REVIEW.minComment} karakter.`);
  const productId = +form.dataset.product;
  await S.backend.addReview({ orderId: +form.dataset.order, productId, rating, comment, files: R.files.map(f => f.file) });
  R.files.forEach(f => URL.revokeObjectURL(f.url)); Object.assign(R, { key: '', files: [] });
  await reload(); D.id = null; go('#/produk/' + productId); toast('Terima kasih, review tersimpan.');
};
