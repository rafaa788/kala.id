/* Adapter mode demo: data di localStorage, foto/video di IndexedDB (localStorage hanya muat sekitar 5 MB). */
function createLocalBackend() {
  const KEY = 'kala_demo_v2';
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch {} const d = seedDemo(); write(d); return d; };
  const write = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { throw new Error('Penyimpanan browser penuh atau diblokir.'); } };
  const fail = m => { throw new Error(m); };
  const sessionUser = d => d.users.find(u => u.id === d.session) || null;
  const need = d => sessionUser(d) || fail('Silakan masuk dulu.');
  const nextId = d => ++d.seq;

  const media = () => new Promise((res, rej) => {
    const r = indexedDB.open('kala_media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const idb = async (mode, fn) => {
    const db = await media();
    return new Promise((res, rej) => {
      const tx = db.transaction('files', mode), req = fn(tx.objectStore('files'));
      tx.oncomplete = () => res(req?.result); tx.onerror = tx.onabort = () => rej(new Error('Gagal menyimpan file. Ruang penyimpanan mungkin penuh.'));
    });
  };
  const urls = new Map();
  const withUrls = async list => Promise.all(list.map(async r => ({
    ...r, media: (await Promise.all(r.media.map(async m => {
      if (!urls.has(m.key)) { const blob = await idb('readonly', s => s.get(m.key)); if (blob) urls.set(m.key, URL.createObjectURL(blob)); }
      return { ...m, url: urls.get(m.key) };
    }))).filter(m => m.url)
  })));
  const newest = (a, b) => b.createdAt.localeCompare(a.createdAt);
  const withRatings = d => d.products.map(p => {
    const r = d.reviews.filter(x => x.productId === p.id && !x.hidden);
    return { ...p, reviewCount: r.length, rating: r.length ? r.reduce((a, x) => a + x.rating, 0) / r.length : 0 };
  });
  const restock = (d, o) => o.items.forEach(i => {
    const p = d.products.find(x => x.id === i.productId), v = p?.variants.find(x => x.id === i.variantId);
    if (v) v.stock += i.qty;
    if (p) p.sold = Math.max(0, p.sold - i.qty);
  });
  const move = (o, status) => { o.status = status; o.history.push({ status, at: new Date().toISOString() }); };

  return {
    demo: true,
    async init(onChange) { read(); addEventListener('storage', e => e.key === KEY && onChange()); },
    async user() { const u = sessionUser(read()); return u && { id: u.id, email: u.email, name: u.name }; },
    async signIn(email, password) {
      const d = read(), u = d.users.find(x => x.email === email.toLowerCase() && x.password === password) || fail('Email atau password salah.');
      d.session = u.id; write(d);
    },
    async signUp(name, email, password) {
      const d = read(); if (d.users.some(x => x.email === email.toLowerCase())) fail('Email sudah terdaftar. Silakan masuk.');
      const u = { id: 'u' + nextId(d), email: email.toLowerCase(), password, name }; d.users.push(u); d.session = u.id; write(d); return {};
    },
    async signOut() { const d = read(); d.session = null; write(d); },
    async catalog() { const d = read(); return { products: withRatings(d), settings: d.settings }; },
    async getProfile() { const d = read(), u = need(d); return { name: u.name, phone: '', address: '', city: '', postal: '', payment: 'QRIS', ...d.profiles[u.id] }; },
    async saveProfile(p) { const d = read(), u = need(d); u.name = p.name; d.profiles[u.id] = p; write(d); },
    async getUserData() { const d = read(), u = need(d); return d.userData[u.id] || { cart: [], wishlist: [] }; },
    async saveUserData(data) { const d = read(), u = need(d); d.userData[u.id] = data; write(d); },
    async checkout({ items, voucher, recipient, payment }) {
      const d = read(), u = need(d);
      if (!items.length) fail('Keranjang kosong.');
      if (Object.keys(validateRecipient(recipient)).length) fail('Data penerima belum lengkap.');
      const lines = items.map(i => {
        const p = d.products.find(x => x.id === i.productId && x.active), v = p?.variants.find(x => x.id === i.variantId);
        if (!v) fail('Ada produk yang sudah tidak tersedia.');
        if (!Number.isInteger(i.qty) || i.qty < 1) fail('Jumlah barang tidak valid.');
        if (v.stock < i.qty) fail(`Stok ${p.name} (${v.color}, ${v.size}) tinggal ${v.stock}.`);
        v.stock -= i.qty; p.sold += i.qty;
        return { productId: p.id, variantId: v.id, name: p.name, price: priceOf(p, v, d.settings), qty: i.qty, size: v.size, color: v.color };
      });
      const t = totals(lines, voucher, d.settings), at = new Date().toISOString();
      const order = { id: nextId(d), userId: u.id, email: u.email, items: lines, ...t, voucher: t.discount ? voucher : null, recipient, payment, status: 'belum_bayar', createdAt: at, history: [{ status: 'belum_bayar', at }] };
      d.orders.push(order); write(d); return order;
    },
    async myOrders() { const d = read(), u = need(d); return d.orders.filter(o => o.userId === u.id).sort(newest); },
    async orderAction(id, action) {
      const d = read(), u = need(d), o = d.orders.find(x => x.id === id && x.userId === u.id) || fail('Pesanan tidak ditemukan.');
      if (action === 'bayar' && o.status === 'belum_bayar') move(o, 'dikemas');
      else if (action === 'terima' && o.status === 'dikirim') move(o, 'selesai');
      else if (action === 'batal' && o.status === 'belum_bayar') { move(o, 'batal'); restock(d, o); }
      else fail('Aksi tidak bisa dilakukan untuk status ini.');
      write(d);
    },
    async reviews(productId) { return withUrls(read().reviews.filter(r => r.productId === productId && !r.hidden).sort(newest)); },
    async myReviews() { const d = read(), u = need(d); return d.reviews.filter(r => r.userId === u.id).map(r => ({ orderId: r.orderId, productId: r.productId })); },
    async addReview({ orderId, productId, rating, comment, files }) {
      let d = read(), u = need(d);
      const eligible = db => db.orders.some(o => o.id === orderId && o.userId === u.id && o.status === 'selesai' && o.items.some(i => i.productId === productId));
      const check = db => {
        if (!eligible(db)) fail('Review hanya untuk produk dari pesanan yang sudah selesai.');
        if (db.reviews.some(r => r.orderId === orderId && r.productId === productId)) fail('Produk ini sudah direview.');
      };
      check(d);
      if (!(rating >= 1 && rating <= 5) || comment.trim().length < CONFIG.REVIEW.minComment) fail('Rating dan komentar wajib diisi.');
      const saved = [];
      for (const f of files) {
        const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        await idb('readwrite', s => s.put(f, key));
        saved.push({ type: f.type.startsWith('video') ? 'video' : 'image', key });
      }
      d = read(); check(d);
      d.reviews.push({ id: nextId(d), orderId, productId, userId: u.id, reviewer: u.name, rating, comment: comment.trim(), media: saved, hidden: false, createdAt: new Date().toISOString() });
      write(d);
    },
    // ---- admin (mode demo tidak memakai login admin) ----
    async isAdmin() { return true; },
    async adminData() { const d = read(); return { orders: [...d.orders].sort(newest), products: withRatings(d), reviews: await withUrls([...d.reviews].sort(newest)), settings: d.settings }; },
    async adminStatus(id, status) {
      const d = read(), o = d.orders.find(x => x.id === id) || fail('Pesanan tidak ditemukan.');
      if (!(ADMIN_NEXT[o.status] || []).includes(status)) fail('Perubahan status tidak diizinkan.');
      move(o, status); if (status === 'batal') restock(d, o); write(d);
    },
    async saveProduct(input) {
      const d = read(), old = d.products.find(p => p.id === input.id);
      const variants = input.variants.map(v => ({ ...v, id: v.id || nextId(d) }));
      if (old) Object.assign(old, input, { variants }); else d.products.push({ sold: 0, isNew: true, ...input, id: nextId(d), variants });
      write(d);
    },
    async deleteProduct(id) {
      const d = read();
      if (d.reviews.some(r => r.productId === id) || d.orders.some(o => o.items.some(i => i.productId === id))) fail('Produk sudah punya pesanan atau review. Ubah menjadi Nonaktif.');
      d.products = d.products.filter(p => p.id !== id); write(d);
    },
    async moderate(id, hidden) { const d = read(); d.reviews.find(r => r.id === id).hidden = hidden; write(d); },
    async deleteReview(id) {
      const d = read(), r = d.reviews.find(x => x.id === id);
      for (const m of r.media) await idb('readwrite', s => s.delete(m.key));
      d.reviews = d.reviews.filter(x => x.id !== id); write(d);
    },
    async saveSettings(s) { const d = read(); d.settings = { ...d.settings, ...s }; write(d); }
  };
}
