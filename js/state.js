const state = {
    activeTab: 'home',
    selectedCategory: 'Semua',
    sortBy: 'populer',
    searchQuery: '',
    carouselIndex: 0,
    wishlist: new Set(),
    cart: [],
    promoCode: null,
    discountPercent: 0,
    modalProduct: null,
    selectedSize: 'M',
    selectedColor: '',
    showSizeGuide: false
};

let toastTimer = null;
let carouselInterval = null;
let flashSecondsLeft = CONFIG.FLASH_SALE_DURATION_SECONDS;

function isDesktop() {
    return window.matchMedia('(min-width: 1024px)').matches;
}