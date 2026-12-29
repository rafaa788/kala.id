window.onload = async function () {
    const now = new Date();
    const statusTime = document.getElementById('status-time');
    if (statusTime) {
        statusTime.textContent =
            `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    // Wajib login
    try {
        sb = await initSupabase();
        const { data: { session } } = await sb.auth.getSession();
        if (!session) {
            location.href = 'kala-login.html';
            return;
        }
        currentUser = session.user;
    } catch (err) {
        console.error(err);
        showToast('Tidak bisa terhubung ke server');
    }

    // Search bindings
    const searchInput = document.getElementById('search-input');
    const clearBtn = document.getElementById('clear-search');
    searchInput?.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        clearBtn?.classList.toggle('hidden', !state.searchQuery);
        renderProducts();
    });
    document.getElementById('desktop-search')?.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderProducts();
    });

    if (currentUser) {
        try {
            await loadProducts();
            await Promise.all([loadProfile(), loadUserData(), loadOrders()]);
            subscribeRealtime();
        } catch (err) {
            console.error('Gagal memuat data Supabase:', err);
            showToast('Gagal memuat data. Sudah jalankan setup.sql?');
        }
        renderProfile();
    }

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
