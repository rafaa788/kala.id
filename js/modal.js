function openProductModal(productId) {
    const p = getProductById(productId);
    if (!p) return;
    state.modalProduct = p;
    state.selectedSize = p.sizes.includes('M') ? 'M' : p.sizes[0];
    state.selectedColor = p.colors[0].name;
    state.showSizeGuide = false;
    renderProductModal();
    document.getElementById('product-modal').classList.remove('hidden');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.add('hidden');
    state.modalProduct = null;
}

function toggleSizeGuide() {
    state.showSizeGuide = !state.showSizeGuide;
    renderProductModal();
}

function renderProductModal() {
    const p = state.modalProduct;
    if (!p) return;
    const disc = getDiscount(p.price, p.originalPrice);
    const isLiked = state.wishlist.has(p.id);

    // Main body (image + info)
    document.getElementById('product-modal-body').innerHTML = `
        <div class="relative h-[280px] sm:h-[360px] img-fallback overflow-hidden">
            <img src="${p.image}" alt="${p.name}" onerror="handleImgError(this)" class="w-full h-full object-cover">
            <button onclick="closeProductModal()" class="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-md" aria-label="Tutup">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
            <button onclick="toggleWishlist(${p.id}); renderProductModal();" class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-md" aria-label="Favorit">
                <svg class="w-4 h-4 ${isLiked ? 'text-coral fill-coral' : 'text-charcoal'}" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                </svg>
            </button>
            ${disc ? `<span class="absolute bottom-3 left-3 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-coral text-white shadow">Hemat ${disc}%</span>` : ''}
        </div>

        <div class="p-4 sm:p-6 space-y-4">
            <div>
                <div class="flex flex-wrap items-center gap-1.5 mb-2">
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Gratis Ongkir</span>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface text-charcoal">100% Original</span>
                    <span class="ml-auto text-[11px] font-bold flex items-center gap-1">
                        <svg class="w-3.5 h-3.5 text-amber-500 fill-amber-500" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                        ${p.rating} (${formatSold(p.sold)})
                    </span>
                </div>
                <h2 class="text-lg sm:text-2xl font-extrabold leading-tight">${p.name}</h2>
                <div class="flex items-baseline gap-2 mt-1">
                    <span class="text-xl sm:text-3xl font-extrabold text-terracotta">${formatRupiah(p.price)}</span>
                    ${p.originalPrice ? `<span class="text-xs sm:text-base text-neutral-400 line-through">${formatRupiah(p.originalPrice)}</span>` : ''}
                </div>
                <p class="text-xs sm:text-sm text-neutral-600 mt-2 leading-relaxed">${p.description}</p>
            </div>

            <div>
                <p class="text-xs sm:text-sm font-bold mb-2">Warna: <span class="text-neutral-500 font-semibold">${state.selectedColor}</span></p>
                <div class="flex items-center gap-2.5">
                    ${p.colors.map(c => `
                        <button onclick="state.selectedColor='${c.name}'; renderProductModal();" title="${c.name}" class="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition ${
                            state.selectedColor === c.name ? 'border-terracotta scale-110 ring-2 ring-terracotta/25' : 'border-neutral-200'
                        }" style="background:${c.hex}"></button>
                    `).join('')}
                </div>
            </div>

            <div>
                <div class="flex items-center justify-between mb-2">
                    <p class="text-xs sm:text-sm font-bold">Pilih Ukuran</p>
                    <button onclick="toggleSizeGuide()" class="text-[11px] sm:text-xs font-bold text-terracotta flex items-center gap-1">
                        <i data-lucide="ruler" class="w-3.5 h-3.5"></i> Panduan Ukuran
                    </button>
                </div>
                <div class="flex flex-wrap gap-2">
                    ${p.sizes.map(s => `
                        <button onclick="state.selectedSize='${s}'; renderProductModal();" class="min-w-[48px] px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border transition ${
                            state.selectedSize === s
                                ? 'bg-charcoal text-white border-charcoal'
                                : 'bg-white text-charcoal border-neutral-200 hover:border-charcoal'
                        }">${s}</button>
                    `).join('')}
                </div>
                ${state.showSizeGuide ? `
                    <div class="mt-3 p-3 rounded-2xl bg-surface text-[11px] sm:text-xs space-y-1.5 border border-black/5">
                        <div class="grid grid-cols-3 font-bold border-b border-neutral-200 pb-1">
                            <span>Ukuran</span><span>Lebar Dada</span><span>Panjang</span>
                        </div>
                        <div class="grid grid-cols-3 text-neutral-600"><span>S</span><span>50 cm</span><span>68 cm</span></div>
                        <div class="grid grid-cols-3 text-neutral-600"><span>M</span><span>52 cm</span><span>70 cm</span></div>
                        <div class="grid grid-cols-3 text-neutral-600"><span>L</span><span>55 cm</span><span>72 cm</span></div>
                        <div class="grid grid-cols-3 text-neutral-600"><span>XL</span><span>58 cm</span><span>74 cm</span></div>
                    </div>
                ` : ''}
            </div>

            <div class="flex items-center gap-2.5 p-3 rounded-2xl bg-surface text-[11px] sm:text-xs text-neutral-600">
                <i data-lucide="shield-check" class="w-5 h-5 text-emerald-600 shrink-0"></i>
                <span><strong class="text-charcoal">Kirim hari ini dari Depok</strong> • Garansi 7 hari retur.</span>
            </div>

            <div id="product-reviews"></div>
        </div>
    `;

    // Footer (mobile bottom sheet)
    document.getElementById('product-modal-footer').innerHTML = `
        <button onclick="addSelectedToCart(false)" class="flex-1 py-3 rounded-2xl border-2 border-charcoal text-charcoal text-xs font-extrabold">
            + Keranjang
        </button>
        <button onclick="addSelectedToCart(true)" class="flex-1 py-3 rounded-2xl bg-charcoal text-white text-xs font-extrabold shadow-md">
            Beli Sekarang
        </button>
    `;

    // Side panel (desktop only)
    const side = document.getElementById('product-modal-side');
    if (side) {
        side.innerHTML = `
            <div class="p-6 flex-1 flex flex-col justify-between">
                <div>
                    <p class="text-xs font-bold uppercase tracking-wider text-neutral-400">${p.category}</p>
                    <h3 class="text-2xl font-extrabold mt-1">${p.name}</h3>
                    <div class="flex items-baseline gap-2 mt-3">
                        <span class="text-3xl font-extrabold text-terracotta">${formatRupiah(p.price)}</span>
                        ${p.originalPrice ? `<span class="text-base text-neutral-400 line-through">${formatRupiah(p.originalPrice)}</span>` : ''}
                    </div>
                    <div class="mt-4 flex items-center gap-1 text-sm">
                        <svg class="w-4 h-4 text-amber-500 fill-amber-500" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                        <span class="font-bold">${p.rating}</span>
                        <span class="text-neutral-500">• ${formatSold(p.sold)} terjual</span>
                    </div>
                </div>
                <div class="space-y-3">
                    <button onclick="addSelectedToCart(false)" class="w-full py-3.5 rounded-2xl border-2 border-charcoal text-charcoal text-sm font-extrabold">
                        + Keranjang
                    </button>
                    <button onclick="addSelectedToCart(true)" class="w-full py-3.5 rounded-2xl bg-charcoal text-white text-sm font-extrabold shadow-md">
                        Beli Sekarang
                    </button>
                </div>
            </div>
        `;
    }

    refreshIcons();
    loadReviews(p.id);
}

function addSelectedToCart(goToCart) {
    const p = state.modalProduct;
    if (!p) return;
    addToCartInternal(p.id, state.selectedSize, state.selectedColor);
    closeProductModal();
    if (goToCart) {
        switchTab('cart');
    } else {
        showToast('Ditambahkan ke keranjang');
    }
}