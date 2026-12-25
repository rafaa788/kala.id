function renderFlashSale() {
    const items = PRODUCTS.filter(p => p.flashSale);
    const html = items.map(p => {
        const disc = getDiscount(p.price, p.originalPrice);
        const pct = Math.min(100, Math.round((p.stockSold / p.stockTotal) * 100));
        return `
            <div onclick="openProductModal(${p.id})" class="bg-white rounded-2xl overflow-hidden border border-black/5 shadow-sm hover:shadow-md transition cursor-pointer">
                <div class="relative h-[126px] sm:h-[180px] img-fallback overflow-hidden">
                    <img src="${p.image}" alt="${p.name}" onerror="handleImgError(this)" class="w-full h-full object-cover">
                    ${disc ? `<span class="absolute top-2 left-2 text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 rounded-md bg-coral text-white">-${disc}%</span>` : ''}
                </div>
                <div class="p-2.5 sm:p-3.5 space-y-1.5">
                    <h4 class="text-[11px] sm:text-sm font-bold text-charcoal truncate">${p.name}</h4>
                    <p class="text-[13px] sm:text-base font-extrabold text-coral leading-none">${formatRupiah(p.price)}</p>
                    <div class="space-y-1 pt-0.5">
                        <div class="w-full h-1.5 bg-red-100 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-coral to-terracotta rounded-full" style="width:${pct}%"></div>
                        </div>
                        <p class="text-[9px] sm:text-[11px] font-bold text-neutral-500">Terjual ${p.stockSold}/${p.stockTotal}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const trackM = document.getElementById('flash-sale-track');
    const trackD = document.getElementById('flash-sale-track-desktop');
    if (trackM) {
        // Mobile: horizontal scroll
        trackM.className = 'flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1';
        trackM.innerHTML = items.map(p => {
            const disc = getDiscount(p.price, p.originalPrice);
            const pct = Math.min(100, Math.round((p.stockSold / p.stockTotal) * 100));
            return `
                <div onclick="openProductModal(${p.id})" class="w-[140px] shrink-0 bg-white rounded-2xl overflow-hidden border border-black/5 shadow-sm cursor-pointer">
                    <div class="relative h-[126px] img-fallback overflow-hidden">
                        <img src="${p.image}" alt="${p.name}" onerror="handleImgError(this)" class="w-full h-full object-cover">
                        ${disc ? `<span class="absolute top-2 left-2 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-coral text-white">-${disc}%</span>` : ''}
                    </div>
                    <div class="p-2.5 space-y-1.5">
                        <h4 class="text-[11px] font-bold truncate">${p.name}</h4>
                        <p class="text-[13px] font-extrabold text-coral">${formatRupiah(p.price)}</p>
                        <div class="space-y-1">
                            <div class="w-full h-1.5 bg-red-100 rounded-full overflow-hidden">
                                <div class="h-full bg-gradient-to-r from-coral to-terracotta" style="width:${pct}%"></div>
                            </div>
                            <p class="text-[9px] font-bold text-neutral-500">Terjual ${p.stockSold}/${p.stockTotal}</p>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    if (trackD) {
        // Desktop: grid
        trackD.innerHTML = html;
    }
}

function startFlashTimer() {
    setInterval(() => {
        if (flashSecondsLeft > 0) flashSecondsLeft--;
        const h = String(Math.floor(flashSecondsLeft / 3600)).padStart(2, '0');
        const m = String(Math.floor((flashSecondsLeft % 3600) / 60)).padStart(2, '0');
        const s = String(flashSecondsLeft % 60).padStart(2, '0');
        ['timer-h', 'timer-h-desktop'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = h;
        });
        ['timer-m', 'timer-m-desktop'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = m;
        });
        ['timer-s', 'timer-s-desktop'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = s;
        });
    }, 1000);
}

function renderCategories() {
    const html = CATEGORIES.map(cat => {
        const active = state.selectedCategory === cat.name;
        return `
            <button onclick="selectCategory('${cat.name}')" class="flex flex-col items-center gap-1.5 shrink-0 group">
                <span class="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center transition-all duration-200 border ${
                    active
                        ? 'bg-charcoal text-white border-charcoal shadow-md scale-105'
                        : 'bg-white text-charcoal border-black/5 group-hover:border-charcoal/25'
                }">
                    <i data-lucide="${cat.icon === 'coat-hanger' ? 'layers' : cat.icon}" class="w-5 h-5 sm:w-6 sm:h-6"></i>
                </span>
                <span class="text-[10px] sm:text-xs ${active ? 'font-extrabold text-charcoal' : 'font-semibold text-neutral-500'}">${cat.name}</span>
            </button>
        `;
    }).join('');

    const m = document.getElementById('category-icons');
    const d = document.getElementById('category-icons-desktop');
    if (m) m.innerHTML = html;
    if (d) d.innerHTML = html;
    refreshIcons();
}

function renderSortChips() {
    const html = SORT_OPTIONS.map(opt => {
        const active = state.sortBy === opt.id;
        return `
            <button onclick="selectSort('${opt.id}')" class="shrink-0 px-3.5 py-1.5 rounded-full text-[11px] sm:text-sm font-bold transition border active:scale-95 ${
                active
                    ? 'bg-terracotta text-white border-terracotta shadow-sm'
                    : 'bg-white text-neutral-600 border-black/5 hover:border-charcoal/20'
            }">${opt.label}</button>
        `;
    }).join('');

    const m = document.getElementById('sort-chips');
    const d = document.getElementById('sort-chips-desktop');
    if (m) m.innerHTML = html;
    if (d) d.innerHTML = html;
}

function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = PRODUCTS.filter(p => {
        const matchCat = state.selectedCategory === 'Semua' || p.category === state.selectedCategory;
        const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
        return matchCat && matchQ;
    });

    switch (state.sortBy) {
        case 'terbaru': list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0)); break;
        case 'termurah': list.sort((a, b) => a.price - b.price); break;
        case 'rating': list.sort((a, b) => b.rating - a.rating || b.sold - a.sold); break;
        default: list.sort((a, b) => b.sold - a.sold); break;
    }
    return list;
}

function renderProducts() {
    const items = getFilteredProducts();
    const countText = `${items.length} produk`;

    ['product-count', 'product-count-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = countText;
    });

    // Grid template: 2 cols mobile, 4 cols desktop (handled by class)
    const cardHtml = items.map(p => {
        const isLiked = state.wishlist.has(p.id);
        const disc = getDiscount(p.price, p.originalPrice);
        return `
            <article onclick="openProductModal(${p.id})" class="bg-white rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm hover:shadow-md transition cursor-pointer flex flex-col">
                <div class="relative h-[168px] sm:h-[220px] img-fallback overflow-hidden">
                    <img src="${p.image}" alt="${p.name}" onerror="handleImgError(this)" class="w-full h-full object-cover transition-transform duration-300 hover:scale-105">
                    ${disc ? `<span class="absolute top-2 left-2 text-[9px] sm:text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-terracotta text-white">-${disc}%</span>` : ''}
                    <button onclick="event.stopPropagation(); toggleWishlist(${p.id}, this)" class="absolute top-2 right-2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm active:scale-90 transition" aria-label="Favorit">
                        <svg class="w-4 h-4 sm:w-5 sm:h-5 ${isLiked ? 'text-coral fill-coral' : 'text-neutral-500'}" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                        </svg>
                    </button>
                </div>
                <div class="p-3 sm:p-4 flex-1 flex flex-col justify-between">
                    <div>
                        <p class="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-neutral-400">${p.category}</p>
                        <h4 class="text-[12px] sm:text-base font-bold text-charcoal mt-0.5 leading-snug line-clamp-2">${p.name}</h4>
                    </div>
                    <div class="mt-2 sm:mt-3 space-y-1">
                        <div class="flex items-baseline gap-1.5 flex-wrap">
                            <span class="text-[14px] sm:text-lg font-extrabold">${formatRupiah(p.price)}</span>
                            ${p.originalPrice ? `<span class="text-[10px] sm:text-xs text-neutral-400 line-through">${formatRupiah(p.originalPrice)}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-1 text-[10px] sm:text-xs text-neutral-500">
                            <svg class="w-3 h-3 sm:w-4 sm:h-4 text-amber-500 fill-amber-500" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                            <span class="font-bold text-charcoal">${p.rating}</span>
                            <span>• ${formatSold(p.sold)} terjual</span>
                        </div>
                    </div>
                </div>
            </article>
        `;
    }).join('');

    const gridM = document.getElementById('product-grid');
    const gridD = document.getElementById('product-grid-desktop');
    const emptyM = document.getElementById('home-empty');
    const emptyD = document.getElementById('home-empty-desktop');

    if (items.length === 0) {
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
}

function selectCategory(cat) {
    state.selectedCategory = cat;
    renderCategories();
    renderProducts();
}

function selectSort(sortId) {
    state.sortBy = sortId;
    renderSortChips();
    renderProducts();
}

function clearSearch() {
    ['search-input', 'desktop-search'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    state.searchQuery = '';
    document.getElementById('clear-search')?.classList.add('hidden');
    renderProducts();
}

function resetFilters() {
    state.selectedCategory = 'Semua';
    state.sortBy = 'populer';
    clearSearch();
    renderCategories();
    renderSortChips();
    renderProducts();
}

function scrollToProducts() {
    const el = document.getElementById(isDesktop() ? 'products-anchor-desktop' : 'products-anchor');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}