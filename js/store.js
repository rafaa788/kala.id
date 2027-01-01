/* ============================================
   KALA.ID — DATA ONLINE & REALTIME
   ============================================ */

let sb = null;
let currentUser = null;
let profile = { full_name: '', phone: '', address: '', payment: 'QRIS' };
let orders = [];
let myReviews = new Set();
let lastSaved = '';
let saveTimer = null;

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function toProduct(p) {
    return {
        id: p.id, name: p.name, category: p.category,
        price: p.price, originalPrice: p.original_price,
        rating: Number(p.rating), sold: p.sold,
        isNew: p.is_new, flashSale: p.flash_sale,
        stockSold: p.stock_sold, stockTotal: p.stock_total, stock: p.stock,
        image: p.image, description: p.description,
        sizes: p.sizes, colors: p.colors
    };
}

async function loadProducts() {
    const { data, error } = await sb.from('kala_products').select('*').order('id');
    if (error) throw error;
    if (data.length) PRODUCTS = data.map(toProduct);
}

async function loadProfile() {
    const { data, error } = await sb.from('kala_profiles').select('*').eq('id', currentUser.id).maybeSingle();
    if (error) throw error;
    profile = data || {
        full_name: currentUser.user_metadata?.full_name || currentUser.email.split('@')[0],
        phone: '', address: '', payment: 'QRIS'
    };
}

function userDataSnapshot() {
    return JSON.stringify({ cart: state.cart, wishlist: [...state.wishlist] });
}

async function loadUserData() {
    const { data, error } = await sb.from('kala_user_data').select('*').eq('user_id', currentUser.id).maybeSingle();
    if (error) throw error;
    applyUserData(data);
}

function applyUserData(data) {
    state.cart = data?.cart || [];
    state.wishlist = new Set(data?.wishlist || []);
    lastSaved = userDataSnapshot();
}

// Dipanggil setiap keranjang / favorit berubah
function saveUserData() {
    if (!currentUser || userDataSnapshot() === lastSaved) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
        saveTimer = null;
        const snapshot = userDataSnapshot();
        const { error } = await sb.from('kala_user_data')
            .upsert({ user_id: currentUser.id, ...JSON.parse(snapshot) });
        if (error) return showToast('Gagal menyimpan: ' + error.message);
        lastSaved = snapshot;
    }, 300);
}

async function loadOrders() {
    const [o, r] = await Promise.all([
        sb.from('kala_orders').select('*').order('id', { ascending: false }),
        sb.from('kala_reviews').select('order_id, product_id').eq('user_id', currentUser.id)
    ]);
    if (o.error) throw o.error;
    if (r.error) throw r.error;
    orders = o.data;
    myReviews = new Set(r.data.map(x => `${x.order_id}:${x.product_id}`));
}

function renderStore() {
    renderFlashSale();
    renderProducts();
    renderCart();
    renderWishlist();
    refreshIcons();
}

function subscribeRealtime() {
    const mine = `user_id=eq.${currentUser.id}`;
    sb.channel('kala-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'kala_products' }, async () => {
            await loadProducts();
            renderStore();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'kala_orders', filter: mine }, async () => {
            await loadOrders();
            renderProfile();
            refreshSheet();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'kala_user_data', filter: mine }, payload => {
            if (saveTimer) return; // ada perubahan lokal yang belum terkirim
            applyUserData(payload.new);
            renderStore();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'kala_profiles', filter: `id=eq.${currentUser.id}` }, payload => {
            profile = payload.new;
            renderProfile();
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kala_reviews' }, payload => {
            if (state.modalProduct?.id === payload.new.product_id) loadReviews(payload.new.product_id);
        })
        .subscribe();
}

