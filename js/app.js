window.onload = async function () {
    const now = new Date();
    const statusTime = document.getElementById('status-time');
    if (statusTime) {
        statusTime.textContent =
            `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    // Search bindings
    const searchInput = document.getElementById('search-input');
    const clearBtn = document.getElementById('clear-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            clearBtn?.classList.toggle('hidden', !state.searchQuery);
            renderProducts();
        });
    }

    const desktopSearch = document.getElementById('desktop-search');
    if (desktopSearch) {
        desktopSearch.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            renderProducts();
        });
    }

    // Coba ambil dari Supabase, fallback ke data lokal jika gagal
    try {
        const dbProducts = await fetchProducts({ sortBy: 'populer' });
        if (dbProducts && dbProducts.length > 0) {
            window.PRODUCTS = dbProducts;
            console.log('✅ Produk dimuat dari Supabase:', dbProducts.length);
        } else {
            console.warn('⚠️ Supabase kosong, pakai data lokal');
        }
    } catch (err) {
        console.error('❌ Gagal fetch Supabase, pakai data lokal:', err);
        showToast('Offline mode — pakai data lokal');
    }

    // Coba ambil wishlist & cart jika sudah login
    try {
        const user = await getCurrentUser();
        if (user) {
            const wl = await fetchWishlist();
            state.wishlist = new Set(wl);
            const cart = await fetchCart();
            state.cart = cart;
        }
    } catch (err) {
        console.warn('User belum login / gagal load user data:', err);
    }

    // Initial render
    renderCarousel();
    startCarousel();
    renderFlashSale();
    startFlashTimer();
    renderCategories();
    renderSortChips();
    renderProducts();
    renderCart();
    renderWishlist();
    refreshIcons();

    let lastMode = isDesktop();
    window.addEventListener('resize', () => {
        const currentMode = isDesktop();
        if (currentMode !== lastMode) {
            lastMode = currentMode;
            renderProducts();
            renderCart();
            renderWishlist();
        }
    });
};