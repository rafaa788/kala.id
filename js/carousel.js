function renderCarousel() {
    const html = HERO_SLIDES.map(s => `
        <div class="relative w-full h-full shrink-0 overflow-hidden bg-gradient-to-br from-neutral-800 to-charcoal">
            <img src="${s.image}" alt="${s.title}" onerror="handleImgError(this)" class="w-full h-full object-cover opacity-80">
            <div class="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent"></div>
            <div class="absolute inset-0 p-5 sm:p-10 flex flex-col justify-center max-w-[260px] sm:max-w-md">
                <span class="inline-block w-fit text-[9px] sm:text-xs font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-terracotta text-white mb-2">${s.badge}</span>
                <h2 class="text-[20px] sm:text-4xl font-extrabold text-white leading-[1.15] whitespace-pre-line">${s.title}</h2>
                <p class="text-[11px] sm:text-sm text-white/80 mt-1.5 sm:mt-3">${s.subtitle}</p>
                <button onclick="selectCategory('${s.filter}'); scrollToProducts();" class="mt-3 sm:mt-5 w-fit px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-white text-charcoal text-[11px] sm:text-sm font-extrabold flex items-center gap-1">
                    ${s.cta} <i data-lucide="arrow-right" class="w-3.5 h-3.5 sm:w-4 sm:h-4"></i>
                </button>
            </div>
        </div>
    `).join('');

    const dotsHtml = HERO_SLIDES.map((_, idx) => `
        <button onclick="goToSlide(${idx})" class="h-1.5 rounded-full transition-all duration-300 ${
            idx === state.carouselIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45'
        }"></button>
    `).join('');

    const trackM = document.getElementById('carousel-track');
    const dotsM = document.getElementById('carousel-dots');
    const trackD = document.getElementById('carousel-track-desktop');
    const dotsD = document.getElementById('carousel-dots-desktop');

    if (trackM) trackM.innerHTML = html;
    if (dotsM) dotsM.innerHTML = dotsHtml;
    if (trackD) trackD.innerHTML = html;
    if (dotsD) dotsD.innerHTML = dotsHtml;

    refreshIcons();
}

function goToSlide(idx) {
    state.carouselIndex = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
    const translate = `translateX(-${state.carouselIndex * 100}%)`;
    ['carousel-track', 'carousel-track-desktop'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.transform = translate;
    });
    ['carousel-dots', 'carousel-dots-desktop'].forEach(id => {
        const dots = document.getElementById(id);
        if (!dots) return;
        Array.from(dots.children).forEach((dot, i) => {
            dot.className = `h-1.5 rounded-full transition-all duration-300 ${
                i === state.carouselIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45'
            }`;
        });
    });
}

function startCarousel() {
    clearInterval(carouselInterval);
    carouselInterval = setInterval(() => goToSlide(state.carouselIndex + 1), CONFIG.CAROUSEL_INTERVAL_MS);
}