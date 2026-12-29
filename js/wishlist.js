function renderWishlist() {
    const liked = PRODUCTS.filter(p => state.wishlist.has(p.id));
    const pillText = `${liked.length} item`;

    ['wishlist-count-pill', 'wishlist-count-pill-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = pillText;
    });

    const cardHtml = liked.map(p => `
        <div class="bg-white rounded-2xl overflow-hidden border border-black/5 shadow-sm flex flex-col">
            <div onclick="openProductModal(${p.id})" class="relative h-36 sm:h-52 img-fallback cursor-pointer overflow-hidden">
                <img src="${p.image}" alt="${p.name}" onerror="handleImgError(this)" class="w-full h-full object-cover">
                <button onclick="event.stopPropagation(); toggleWishlist(${p.id})" class="absolute top-2 right-2 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/90 flex items-center justify-center shadow-sm">
                    <svg class="w-3.5 h-3.5 sm:w-4 sm:h-4 text-coral fill-coral" viewBox="0 0 24 24" fill="currentColor"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
                </button>
            </div>
            <div class="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                    <h4 onclick="openProductModal(${p.id})" class="text-[11px] sm:text-sm font-bold line-clamp-1 cursor-pointer">${p.name}</h4>
                    <p class="text-[13px] sm:text-lg font-extrabold text-terracotta mt-0.5">${formatRupiah(p.price)}</p>
                </div>
                <button onclick="quickAddToCart(${p.id})" class="w-full py-2 sm:py-2.5 rounded-xl bg-charcoal text-white text-[11px] sm:text-sm font-bold">
                    + Keranjang
                </button>
            </div>
        </div>
    `).join('');

    const gridM = document.getElementById('wishlist-grid');
    const gridD = document.getElementById('wishlist-grid-desktop');
    const emptyM = document.getElementById('wishlist-empty');
    const emptyD = document.getElementById('wishlist-empty-desktop');

    if (liked.length === 0) {
        if (gridM) gridM.innerHTML = '';
        if (gridD) gridD.innerHTML = '';
        emptyM?.classList.remove('hidden');
        emptyD?.classList.remove('hidden');
        refreshIcons();
        return;
    }

    emptyM?.classList.add('hidden');
    emptyD?.classList.add('hidden');
    if (gridM) gridM.innerHTML = cardHtml;
    if (gridD) gridD.innerHTML = cardHtml;
    refreshIcons();
}

function toggleWishlist(productId, btnEl) {
    const liked = state.wishlist.has(productId);
    if (liked) {
        state.wishlist.delete(productId);
        showToast('Dihapus dari favorit');
    } else {
        state.wishlist.add(productId);
        showToast('Disimpan ke favorit');
    }
    if (btnEl) {
        btnEl.classList.remove('animate-heart-pop');
        void btnEl.offsetWidth;
        btnEl.classList.add('animate-heart-pop');
    }
    saveUserData();
    renderProducts();
    if (state.activeTab === 'wishlist') renderWishlist();
}

function quickAddToCart(productId) {
    const p = getProductById(productId);
    if (!p) return;
    addToCartInternal(p.id, p.sizes[0], p.colors[0].name);
    showToast(`${p.name} ditambahkan ke keranjang`);
}