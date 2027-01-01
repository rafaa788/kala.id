/* ============================================
   KALA.ID — MENU PROFIL
   ============================================ */

const STATUS_LABEL = {
    belum_bayar: 'Belum Bayar', dikemas: 'Dikemas', dikirim: 'Dikirim',
    selesai: 'Diterima', batal: 'Dibatalkan'
};
const PAYMENTS = ['QRIS', 'GoPay', 'BCA Virtual Account', 'COD'];
let sheetRefresh = null; // untuk memperbarui panel pesanan secara realtime

function openSheet(title, html) {
    let sheet = document.getElementById('profile-sheet');
    if (!sheet) {
        sheet = document.createElement('div');
        sheet.id = 'profile-sheet';
        sheet.className = 'fixed inset-0 z-[65] flex items-end sm:items-center justify-center';
        document.body.appendChild(sheet);
    }
    sheet.innerHTML = `
        <div onclick="closeSheet()" class="absolute inset-0 bg-black/50"></div>
        <div class="relative w-full sm:max-w-md max-h-[85vh] overflow-y-auto bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-3">
            <div class="flex items-center justify-between">
                <h3 class="text-base font-extrabold">${title}</h3>
                <button onclick="closeSheet()" class="w-8 h-8 rounded-full bg-surface font-bold" aria-label="Tutup">✕</button>
            </div>
            ${html}
        </div>`;
    sheetRefresh = null;
}

function closeSheet() {
    document.getElementById('profile-sheet')?.remove();
    sheetRefresh = null;
}

function refreshSheet() {
    sheetRefresh?.();
}

const INPUT = 'w-full px-3.5 py-2.5 rounded-xl bg-surface text-sm focus:outline-none';
const BUTTON = 'w-full py-3 rounded-2xl bg-charcoal text-white text-sm font-extrabold';

async function saveProfile(changes) {
    const next = { ...profile, ...changes, id: currentUser.id };
    const { error } = await sb.from('kala_profiles').upsert(next);
    if (error) {
        showToast('Gagal menyimpan: ' + error.message);
        return false;
    }
    profile = next;
    renderProfile();
    showToast('Tersimpan');
    return true;
}

function openEditProfile() {
    openSheet('Edit Profil', `
        <label class="block text-xs font-bold">Nama<input id="f-name" class="${INPUT}" value="${esc(profile.full_name)}"></label>
        <label class="block text-xs font-bold">Nomor HP<input id="f-phone" type="tel" class="${INPUT}" value="${esc(profile.phone)}"></label>
        <button onclick="submitProfile()" class="${BUTTON}">Simpan</button>`);
}

async function submitProfile() {
    const full_name = document.getElementById('f-name').value.trim();
    if (!full_name) return showToast('Nama wajib diisi');
    if (await saveProfile({ full_name, phone: document.getElementById('f-phone').value.trim() })) closeSheet();
}

function openAddress() {
    openSheet('Alamat Pengiriman', `
        <textarea id="f-address" rows="4" class="${INPUT}" placeholder="Jalan, nomor rumah, kecamatan, kota, kode pos">${esc(profile.address)}</textarea>
        <button onclick="submitAddress()" class="${BUTTON}">Simpan Alamat</button>`);
}

async function submitAddress() {
    const address = document.getElementById('f-address').value.trim();
    if (!address) return showToast('Alamat wajib diisi');
    if (await saveProfile({ address })) closeSheet();
}

function openPayment() {
    openSheet('Metode Pembayaran', PAYMENTS.map(m => `
        <button onclick="choosePayment('${m}')" class="w-full py-3 px-4 rounded-2xl border text-left text-sm font-bold ${
            profile.payment === m ? 'border-terracotta bg-terracotta-soft' : 'border-neutral-200'}">${m}</button>`).join(''));
}

async function choosePayment(method) {
    if (await saveProfile({ payment: method })) closeSheet();
}

function openHelp() {
    const faq = [
        ['Bagaimana cara bayar?', 'Buka Belum Bayar lalu tekan Bayar. Saat ini pembayaran masih simulasi.'],
        ['Kapan pesanan dikirim?', 'Status berubah ke Dikirim setelah diproses penjual.'],
        ['Bisa batalkan pesanan?', 'Bisa, selama statusnya masih Belum Bayar.'],
        ['Cara pakai voucher?', 'Masukkan KALA20 di keranjang, minimal belanja Rp 100.000.']
    ];
    openSheet('Pusat Bantuan', faq.map(([q, a]) => `
        <details class="p-3 rounded-2xl bg-surface text-sm"><summary class="font-bold cursor-pointer">${q}</summary>
        <p class="mt-2 text-neutral-600">${a}</p></details>`).join(''));
}

// filter: null = riwayat semua, 'nilai' = pesanan yang menunggu ulasan
function openOrders(filter = null) {
    const title = filter === 'nilai' ? 'Beri Nilai' : filter ? STATUS_LABEL[filter] : 'Riwayat Pesanan';
    const list = orders.filter(o =>
        !filter ? true : filter === 'nilai' ? o.status === 'selesai' && needsReview(o) : o.status === filter);

    openSheet(title, list.length ? list.map(o => `
        <div class="p-3 rounded-2xl border border-neutral-200 text-xs space-y-2">
            <div class="flex justify-between font-extrabold"><span>KALA-${o.id}</span><span class="text-terracotta">${STATUS_LABEL[o.status]}</span></div>
            ${o.items.map(i => `
                <div class="flex justify-between gap-2">
                    <span>${esc(i.name)} (${esc(i.size)}, ${esc(i.color)}) ×${i.qty}</span>
                    ${o.status === 'selesai' && !myReviews.has(`${o.id}:${i.productId}`)
                        ? `<button onclick="openReview(${o.id}, ${i.productId})" class="font-bold text-terracotta shrink-0">Tulis Ulasan</button>` : ''}
                </div>`).join('')}
            <p class="text-neutral-500">${esc(o.payment)} • ${esc(o.address)}</p>
            <p class="font-extrabold">Total ${formatRupiah(o.total)}</p>
            ${o.status === 'belum_bayar' ? `<div class="flex gap-2">
                <button onclick="orderAction(${o.id}, 'batal')" class="flex-1 py-2 rounded-xl border border-neutral-300 font-bold">Batalkan</button>
                <button onclick="orderAction(${o.id}, 'bayar')" class="flex-1 py-2 rounded-xl bg-charcoal text-white font-bold">Bayar (simulasi)</button></div>` : ''}
            ${o.status === 'dikirim' ? `<button onclick="orderAction(${o.id}, 'terima')" class="w-full py-2 rounded-xl bg-charcoal text-white font-bold">Pesanan Diterima</button>` : ''}
        </div>`).join('') : `<p class="py-8 text-center text-sm text-neutral-500">Belum ada pesanan.</p>`);
    sheetRefresh = () => openOrders(filter);
}

async function orderAction(orderId, action) {
    const { error } = await sb.rpc('kala_order_action', { p_order: orderId, p_action: action });
    if (error) return showToast(error.message);
    await loadOrders();
    renderProfile();
    refreshSheet();
}

function needsReview(order) {
    return order.items.some(i => !myReviews.has(`${order.id}:${i.productId}`));
}

function openReview(orderId, productId) {
    openSheet('Tulis Ulasan', `
        <select id="f-rating" class="${INPUT}">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select>
        <textarea id="f-comment" rows="3" maxlength="500" class="${INPUT}" placeholder="Bagaimana barangnya?"></textarea>
        <button onclick="submitReview(${orderId}, ${productId})" class="${BUTTON}">Kirim Ulasan</button>`);
}

async function submitReview(orderId, productId) {
    const { error } = await sb.from('kala_reviews').insert({
        order_id: orderId, product_id: productId, reviewer: profile.full_name,
        rating: Number(document.getElementById('f-rating').value),
        comment: document.getElementById('f-comment').value.trim()
    });
    if (error) return showToast(error.message);
    await loadOrders();
    renderProfile();
    closeSheet();
    showToast('Terima kasih atas ulasannya');
}

async function logout() {
    await sb.auth.signOut();
    location.href = 'kala-login.html';
}

function renderProfile() {
    const name = profile.full_name || currentUser.email;
    const initials = name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
    document.querySelectorAll('[data-profile="name"]').forEach(el => el.textContent = name);
    document.querySelectorAll('[data-profile="email"]').forEach(el => el.textContent = currentUser.email);
    document.querySelectorAll('[data-profile="avatar"]').forEach(el => el.textContent = initials);
    document.querySelectorAll('[data-profile="address"]').forEach(el => el.textContent = profile.address || 'Belum diisi');

    const count = {
        belum_bayar: orders.filter(o => o.status === 'belum_bayar').length,
        dikemas: orders.filter(o => o.status === 'dikemas').length,
        dikirim: orders.filter(o => o.status === 'dikirim').length,
        nilai: orders.filter(o => o.status === 'selesai' && needsReview(o)).length
    };
    document.querySelectorAll('[data-count]').forEach(el => {
        const n = count[el.dataset.count];
        el.textContent = n;
        el.classList.toggle('hidden', !n);
    });
}
