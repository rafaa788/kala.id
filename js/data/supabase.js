/* Adapter Supabase. Harga, stok, dan hak review dihitung/diperiksa di server (supabase/setup.sql). */
function createSupabaseBackend() {
  if (!window.supabase) throw new Error('Library Supabase gagal dimuat.');
  const sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  const BUCKET = 'kala-reviews';
  const run = async q => { const { data, error } = await q; if (error) throw error; return data; };
  const uid = async () => (await sb.auth.getSession()).data.session?.user.id;
  const base = () => location.href.split('#')[0].replace(/[^/]*$/, 'index.html');

  const toProduct = (p, ratings) => {
    const r = ratings.find(x => x.product_id === p.id);
    return {
      id: p.id, name: p.name, category: p.category, price: p.price, originalPrice: p.original_price, flashPrice: p.flash_price,
      flashSale: p.flash_sale, active: p.is_active, isNew: p.is_new, sold: p.sold, image: p.image, images: p.images || [],
      description: p.description || '', material: p.material || '', care: p.care || '', sizeGuide: p.size_guide || '',
      variants: (p.kala_variants || []).filter(v => !v.archived).sort((a, b) => a.id - b.id)
        .map(v => ({ id: v.id, color: v.color, hex: v.hex, size: v.size, stock: v.stock, extra: v.extra })),
      rating: r ? Number(r.avg_rating) : 0, reviewCount: r ? r.review_count : 0
    };
  };
  const toOrder = o => ({
    id: o.id, userId: o.user_id, email: o.email, items: o.items, subtotal: o.subtotal ?? o.total - o.shipping + o.discount,
    discount: o.discount, shipping: o.shipping, total: o.total, voucher: o.voucher,
    recipient: o.recipient || { name: '-', phone: '-', address: o.address }, payment: o.payment, status: o.status,
    createdAt: o.created_at, history: o.history?.length ? o.history : [{ status: o.status, at: o.created_at }]
  });
  const toReview = r => ({ id: r.id, orderId: r.order_id, productId: r.product_id, userId: r.user_id, reviewer: r.reviewer, rating: r.rating, comment: r.comment, media: r.media || [], hidden: r.hidden, createdAt: r.created_at });
  const toSettings = s => ({ storeName: s.store_name, flashEndsAt: s.flash_ends_at, shippingCost: s.shipping_cost, freeShippingMin: s.free_shipping_min });

  async function catalog() {
    const [products, ratings, settings] = await Promise.all([
      run(sb.from('kala_products').select('*, kala_variants(*)').order('id')),
      run(sb.from('kala_ratings').select('*')),
      run(sb.from('kala_settings').select('*').eq('id', 1).single())
    ]);
    return { products: products.map(p => toProduct(p, ratings)), settings: toSettings(settings) };
  }

  return {
    demo: false,
    async init(onChange, onRecovery) {
      sb.auth.onAuthStateChange(event => event === 'PASSWORD_RECOVERY' && onRecovery?.());
      const ch = sb.channel('kala-live');
      ['kala_products', 'kala_variants', 'kala_orders', 'kala_reviews', 'kala_settings']
        .forEach(table => ch.on('postgres_changes', { event: '*', schema: 'public', table }, onChange));
      ch.subscribe();
    },
    async user() {
      const u = (await sb.auth.getSession()).data.session?.user;
      return u ? { id: u.id, email: u.email, name: u.user_metadata?.full_name || u.email.split('@')[0] } : null;
    },
    async signIn(email, password) { await run(sb.auth.signInWithPassword({ email, password })); },
    async signUp(name, email, password) {
      const data = await run(sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: base() } }));
      return { needConfirm: !data.session };
    },
    async signOut() { await run(sb.auth.signOut()); },
    async resetPassword(email) { await run(sb.auth.resetPasswordForEmail(email, { redirectTo: base() })); },
    async updatePassword(password) { await run(sb.auth.updateUser({ password })); },
    async googleEnabled() {
      try { const r = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: CONFIG.SUPABASE_ANON_KEY } }); return !!(await r.json()).external?.google; }
      catch { return false; }
    },
    async signInGoogle() { await run(sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: base() } })); },
    catalog,
    async getProfile() {
      const d = await run(sb.from('kala_profiles').select('*').eq('id', await uid()).maybeSingle());
      const me = await this.user();
      return { name: d?.full_name || me.name, phone: d?.phone || '', address: d?.address || '', city: d?.city || '', postal: d?.postal || '', payment: d?.payment || 'QRIS' };
    },
    async saveProfile({ name, ...p }) { await run(sb.from('kala_profiles').upsert({ id: await uid(), full_name: name, ...p })); },
    async getUserData() {
      const d = await run(sb.from('kala_user_data').select('*').eq('user_id', await uid()).maybeSingle());
      return { cart: d?.cart || [], wishlist: d?.wishlist || [] };
    },
    async saveUserData(d) { await run(sb.from('kala_user_data').upsert({ user_id: await uid(), cart: d.cart, wishlist: d.wishlist })); },
    async checkout({ items, voucher, recipient, payment }) {
      return toOrder(await run(sb.rpc('kala_checkout', { p_items: items, p_voucher: voucher, p_recipient: recipient, p_payment: payment })));
    },
    async myOrders() { return (await run(sb.from('kala_orders').select('*').eq('user_id', await uid()).order('id', { ascending: false }))).map(toOrder); },
    async orderAction(id, action) { await run(sb.rpc('kala_order_action', { p_order: id, p_action: action })); },
    async reviews(productId) { return (await run(sb.from('kala_reviews').select('*').eq('product_id', productId).eq('hidden', false).order('id', { ascending: false }))).map(toReview); },
    async myReviews() { return (await run(sb.from('kala_reviews').select('order_id, product_id').eq('user_id', await uid()))).map(r => ({ orderId: r.order_id, productId: r.product_id })); },
    async addReview({ orderId, productId, rating, comment, files }) {
      const me = await uid(), uploaded = [], media = [];
      try {
        for (const [i, f] of files.entries()) {
          const path = `${me}/${orderId}-${productId}-${Date.now()}-${i}.${f.type.split('/')[1]}`;
          await run(sb.storage.from(BUCKET).upload(path, f, { contentType: f.type }));
          uploaded.push(path);
          media.push({ type: f.type.startsWith('video') ? 'video' : 'image', path, url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl });
        }
        await run(sb.rpc('kala_add_review', { p_order: orderId, p_product: productId, p_rating: rating, p_comment: comment, p_media: media }));
      } catch (e) {
        if (uploaded.length) await sb.storage.from(BUCKET).remove(uploaded);
        throw e;
      }
    },
    async isAdmin() { return !!(await run(sb.rpc('kala_is_admin'))); },
    async adminData() {
      const [c, orders, reviews] = await Promise.all([catalog(), run(sb.from('kala_orders').select('*').order('id', { ascending: false })), run(sb.from('kala_reviews').select('*').order('id', { ascending: false }))]);
      return { ...c, orders: orders.map(toOrder), reviews: reviews.map(toReview) };
    },
    async adminStatus(id, status) { await run(sb.rpc('kala_admin_status', { p_order: id, p_status: status })); },
    async saveProduct(p) {
      await run(sb.rpc('kala_admin_save_product', {
        p_product: {
          id: p.id || null, name: p.name, category: p.category, price: p.price, original_price: p.originalPrice, flash_price: p.flashPrice,
          flash_sale: p.flashSale, is_active: p.active, image: p.image, images: p.images, description: p.description, material: p.material, care: p.care, size_guide: p.sizeGuide
        }, p_variants: p.variants
      }));
    },
    async deleteProduct(id) {
      try { await run(sb.rpc('kala_admin_delete_product', { p_id: id })); }
      catch (e) { throw e.code === '23503' ? new Error('Produk sudah punya pesanan atau review. Ubah menjadi Nonaktif.') : e; }
    },
    async moderate(id, hidden) { await run(sb.from('kala_reviews').update({ hidden }).eq('id', id).select().single()); },
    async deleteReview(id) {
      const r = await run(sb.from('kala_reviews').delete().eq('id', id).select().single());
      const paths = (r.media || []).map(m => m.path).filter(Boolean);
      if (paths.length) await run(sb.storage.from(BUCKET).remove(paths));
    },
    async saveSettings(s) { await run(sb.from('kala_settings').update({ store_name: s.storeName, flash_ends_at: s.flashEndsAt, shipping_cost: s.shippingCost, free_shipping_min: s.freeShippingMin }).eq('id', 1).select().single()); }
  };
}
