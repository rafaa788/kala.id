function formatRupiah(amount) {
    return 'Rp ' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatSold(num) {
    if (num >= 1000) return (num / 1000).toFixed(1).replace('.0', '') + 'rb';
    return num.toString();
}

function getDiscount(price, original) {
    if (!original || original <= price) return null;
    return Math.round(((original - price) / original) * 100);
}

function refreshIcons() {
    if (window.lucide) lucide.createIcons();
}

function handleImgError(el) {
    el.style.opacity = '0';
}

function getProductById(id) {
    return PRODUCTS.find(p => p.id === id);
}

// Helper: set text in all matching IDs (mobile + desktop variants)
function setText(id, value) {
    const mobile = document.getElementById(id);
    const desktop = document.getElementById(id + '-desktop');
    if (mobile) mobile.textContent = value;
    if (desktop) desktop.textContent = value;
}

function setHTML(id, html) {
    const mobile = document.getElementById(id);
    const desktop = document.getElementById(id + '-desktop');
    if (mobile) mobile.innerHTML = html;
    if (desktop) desktop.innerHTML = html;
}

function toggleClass(id, className, add) {
    const mobile = document.getElementById(id);
    const desktop = document.getElementById(id + '-desktop');
    if (mobile) mobile.classList.toggle(className, add);
    if (desktop) desktop.classList.toggle(className, add);
}