function renderCart() {
    const totalQty = state.cart.reduce((s, i) => s + i.qty, 0);

    // Update badges (mobile + desktop)
    ['cart-badge'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = totalQty;
            el.classList.toggle('hidden', totalQty === 0);
        }
    });
    const dBadge = document.getElementById('desktop-cart-badge');
    if (dBadge) {
        dBadge.textContent = totalQty;
        dBadge.classList.toggle('hidden', totalQty === 0);
    }

    if (state.cart.length === 0) {
        ['cart-items', 'cart-items-desktop'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = '';
        });
        ['cart-summary', 'cart-summary-desktop', 'promo-card', 'promo-card-desktop',
         'cart-select-all-row', 'cart-select-all-row-desktop',
         'clear-cart-btn', 'clear-cart-btn-desktop'].forEach(id => {
            document.getElementById(id)?.classList.add('hidden');
        });
        ['cart-empty', 'cart-empty-desktop'].forEach(id => {
            document.getElementById(id)?.classList.remove('hidden');
        });
        refreshIcons();
        return;
    }

    ['cart-empty', 'cart-empty-desktop'].forEach(id => {
        document.getElementById(id)?.classList.add('hidden');
    });
    ['cart-summary', 'cart-summary-desktop', 'promo-card', 'promo-card-desktop',
     'cart-select-all-row', 'cart-select-all-row-desktop',
     'clear-cart-btn', 'clear-cart-btn-desktop'].forEach(id => {
        document.getElementById(id)?.classList.remove('hidden');
    });

    const allSelected = state.cart.every(i => i.selected);
    const selectedItems = state.cart.filter(i => i.selected);

    ['select-all-checkbox', 'select-all-checkbox-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = allSelected;
    });
    ['selected-count', 'selected-count-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = selectedItems.length;
    });

    const itemsHtml = state.cart.map((item, idx) => {
        const p = getProductById(item.productId);
        if (!p) return '';
        return `
            <div class="bg-white rounded-3xl p-3 sm:p-4 border border-black/5 shadow-sm flex gap-3 sm:gap-4 items-center">
                <input type="checkbox" ${item.selected ? 'checked' : ''} onchange="toggleCartItemSelect(${idx}, this.checked)" class="w-4 h-4 accent-terracotta shrink-0 cursor-pointer">
                <div onclick="openProductModal(${p.id})" class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl img-fallback overflow-hidden shrink-0 cursor-pointer">
                    <img src="${p.image}" alt="${p.name}" onerror="handleImgError(this)" class="w-full h-full object-cover">
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-start justify-between gap-2">
                        <h4 class="text-xs sm:text-base font-bold line-clamp-1">${p.name}</h4>
                        <button onclick="removeCartItem(${idx})" class="text-neutral-400 hover:text-coral" aria-label="Hapus">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5 sm:w-4 sm:h-4"></i>
                        </button>
                    </div>
                    <span class="inline-block mt-1 text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-md bg-surface text-neutral-600">${item.size} • ${item.color}</span>
                    <div class="flex items-center justify-between mt-2">
                        <span class="text-[13px] sm:text-base font-extrabold">${formatRupiah(p.price * item.qty)}</span>
                        <div class="flex items-center gap-1.5 bg-surface rounded-xl p-0.5">
                            <button onclick="updateCartQty(${idx}, -1)" class="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-white font-extrabold text-xs flex items-center justify-center shadow-sm">−</button>
                            <span class="w-5 sm:w-6 text-center text-xs sm:text-sm font-bold">${item.qty}</span>
                            <button onclick="updateCartQty(${idx}, 1)" class="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-charcoal text-white font-extrabold text-xs flex items-center justify-center shadow-sm">+</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    ['cart-items', 'cart-items-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = itemsHtml;
    });

    // Calculations
    const subtotal = selectedItems.reduce((sum, item) => {
        const p = getProductById(item.productId);
        return sum + (p ? p.price * item.qty : 0);
    }, 0);
    const selectedQty = selectedItems.reduce((s, i) => s + i.qty, 0);
    const discount = state.discountPercent > 0 ? Math.round(subtotal * (state.discountPercent / 100)) : 0;
    const afterDiscount = subtotal - discount;
    const shipping = selectedItems.length === 0 ? 0 : (afterDiscount >= CONFIG.FREE_SHIPPING_THRESHOLD ? 0 : CONFIG.DEFAULT_SHIPPING_COST);
    const total = afterDiscount + shipping;

    // Update all variants (mobile + desktop)
    ['summary-qty', 'summary-qty-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = selectedQty;
    });
    ['cart-subtotal', 'cart-subtotal-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = formatRupiah(subtotal);
    });
    ['cart-shipping', 'cart-shipping-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = selectedItems.length === 0 ? 'Rp 0' : (shipping === 0 ? 'Gratis' : formatRupiah(shipping));
    });
    ['cart-total', 'cart-total-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = formatRupiah(total);
    });

    ['discount-row', 'discount-row-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (discount > 0) {
            el.classList.remove('hidden');
            const lbl = document.getElementById(id === 'discount-row' ? 'applied-code-label' : 'applied-code-label-desktop');
            if (lbl) lbl.textContent = state.promoCode;
            const amt = document.getElementById(id === 'discount-row' ? 'cart-discount' : 'cart-discount-desktop');
            if (amt) amt.textContent = '-' + formatRupiah(discount);
        } else {
            el.classList.add('hidden');
        }
    });

    ['checkout-btn', 'checkout-btn-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = selectedItems.length === 0;
    });

    refreshIcons();
}

function fillPromoHint() {
    ['promo-input', 'promo-input-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = 'KALA20';
    });
    applyPromoCode();
}

function applyPromoCode() {
    const input = document.getElementById('promo-input') || document.getElementById('promo-input-desktop');
    const code = input.value.trim().toUpperCase();
    const feedback = document.getElementById('promo-feedback') || document.getElementById('promo-feedback-desktop');

    feedback.classList.remove('hidden', 'text-emerald-600', 'text-coral');
    if (code === 'KALA20') {
        state.promoCode = 'KALA20';
        state.discountPercent = 20;
        feedback.textContent = 'Voucher KALA20 berhasil dipakai! Hemat 20%.';
        feedback.classList.add('text-emerald-600');
        showToast('Voucher KALA20 berhasil (-20%)');
    } else {
        state.promoCode = null;
        state.discountPercent = 0;
        feedback.textContent = 'Kode tidak valid. Coba KALA20.';
        feedback.classList.add('text-coral');
        showToast('Kode voucher tidak ditemukan');
    }
    renderCart();
}

function toggleSelectAll(checked) {
    state.cart.forEach(item => item.selected = checked);
    renderCart();
}

function toggleCartItemSelect(idx, checked) {
    if (state.cart[idx]) state.cart[idx].selected = checked;
    renderCart();
}

function addToCartInternal(productId, size, color) {
    const existing = state.cart.find(i => i.productId === productId && i.size === size && i.color === color);
    if (existing) {
        existing.qty += 1;
        existing.selected = true;
    } else {
        state.cart.push({ productId, size, color, qty: 1, selected: true });
    }
    renderCart();
}

function updateCartQty(idx, delta) {
    const item = state.cart[idx];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart.splice(idx, 1);
    renderCart();
}

function removeCartItem(idx) {
    state.cart.splice(idx, 1);
    renderCart();
    showToast('Item dihapus');
}

function clearCart() {
    state.cart = [];
    state.promoCode = null;
    state.discountPercent = 0;
    renderCart();
    showToast('Keranjang dikosongkan');
}

function openCheckoutModal() {
    const selected = state.cart.filter(i => i.selected);
    if (selected.length === 0) return;

    const subtotal = selected.reduce((sum, item) => {
        const p = getProductById(item.productId);
        return sum + (p ? p.price * item.qty : 0);
    }, 0);
    const qty = selected.reduce((s, i) => s + i.qty, 0);
    const discount = state.discountPercent > 0 ? Math.round(subtotal * (state.discountPercent / 100)) : 0;
    const afterDisc = subtotal - discount;
    const shipping = afterDisc >= CONFIG.FREE_SHIPPING_THRESHOLD ? 0 : CONFIG.DEFAULT_SHIPPING_COST;
    const orderId = 'KALA-' + Math.floor(100000 + Math.random() * 900000);

    document.getElementById('checkout-order-info').innerHTML = `
        <div class="flex justify-between"><span class="text-neutral-500">ID Pesanan</span><span class="font-extrabold text-charcoal">${orderId}</span></div>
        <div class="flex justify-between"><span class="text-neutral-500">Total Item</span><span class="font-bold text-charcoal">${qty} barang</span></div>
        ${discount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Diskon (${state.promoCode})</span><span class="font-bold">-${formatRupiah(discount)}</span></div>` : ''}
        <div class="flex justify-between border-t border-neutral-200 pt-1.5"><span class="font-bold text-charcoal">Total Dibayar</span><span class="font-extrabold text-terracotta">${formatRupiah(afterDisc + shipping)}</span></div>
    `;
    document.getElementById('checkout-modal').classList.remove('hidden');
    refreshIcons();
}

function closeCheckoutModal() {
    document.getElementById('checkout-modal').classList.add('hidden');
}

function finishCheckout() {
    state.cart = state.cart.filter(i => !i.selected);
    state.promoCode = null;
    state.discountPercent = 0;
    renderCart();
    closeCheckoutModal();
    switchTab('home');
    showToast('Terima kasih! Pesanan sedang dikemas');
}