function switchTab(tabName) {
    state.activeTab = tabName;

    // Mobile tabs
    document.querySelectorAll('.tab-screen').forEach(s => s.classList.add('hidden'));
    const mobileTab = document.getElementById(`tab-${tabName}`);
    if (mobileTab) mobileTab.classList.remove('hidden');
    const appHeader = document.getElementById('app-header');
    if (appHeader) appHeader.classList.toggle('hidden', tabName !== 'home');

    // Desktop tabs
    document.querySelectorAll('.desktop-tab-screen').forEach(s => s.classList.add('hidden'));
    const desktopTab = document.getElementById(`desktop-tab-${tabName}`);
    if (desktopTab) desktopTab.classList.remove('hidden');

    // Mobile bottom nav styles
    document.querySelectorAll('.nav-btn').forEach(btn => {
        const isActive = btn.dataset.tab === tabName;
        const pill = btn.querySelector('.nav-pill');
        const label = btn.querySelector('.nav-label');
        pill.className = `nav-pill relative px-4 py-1 rounded-full transition-all duration-200 ${
            isActive ? 'bg-terracotta-soft text-terracotta' : 'text-neutral-500'
        }`;
        label.className = `nav-label text-[10px] ${
            isActive ? 'font-extrabold text-charcoal' : 'font-semibold text-neutral-500'
        }`;
    });

    // Scroll to top
    document.getElementById('main-scroll')?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });

    // Refresh views
    if (tabName === 'wishlist') renderWishlist();
    if (tabName === 'cart') renderCart();
    refreshIcons();
}