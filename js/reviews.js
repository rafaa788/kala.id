/* KALA.ID — MODUL ULASAN PRODUK */
const REVIEW_PAGE_SIZE = 5;
let reviewState = { productId: null, filter: 'all', sort: 'newest', page: 1, rows: [], lightbox: null };

function maskReviewer(name) {
    const value = String(name || 'Pembeli');
    if (value.length <= 2) return value[0] + '***';
    return value[0] + '***' + value[value.length - 1];
}
function reviewStars(n) { return `<span class="text-amber-500 tracking-wide">${'★'.repeat(n)}<span class="text-neutral-300">${'★'.repeat(5-n)}</span></span>`; }
function safeMediaUrl(url) {
    try { const u = new URL(url); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
}
function reviewMediaMarkup(media, compact = false) {
    if (!Array.isArray(media)) return '';
    return `<div class="flex flex-wrap gap-2 mt-2">${media.map((raw, index) => {
        const url = safeMediaUrl(raw); if (!url) return '';
        const video = /\.mp4(?:$|\?)/i.test(url);
        return `<button type="button" onclick="openReviewLightbox('${encodeURIComponent(url)}',${video})" class="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-black/10 bg-neutral-100">
          ${video ? `<span class="absolute inset-0 flex items-center justify-center text-xl text-white bg-black/40">▶</span><span class="sr-only">Video ulasan</span>` : `<img src="${esc(url)}" alt="Foto ulasan ${index+1}" class="w-full h-full object-cover">`}
        </button>`;
    }).join('')}</div>`;
}
function openReviewLightbox(encoded, video) {
    const url = decodeURIComponent(encoded);
    const layer = document.createElement('div');
    layer.className = 'fixed inset-0 z-[95] bg-black/90 flex items-center justify-center p-4';
    layer.onclick = () => layer.remove();
    layer.innerHTML = `<button class="absolute top-5 right-5 text-white text-3xl" aria-label="Tutup">×</button>
      ${video ? `<video src="${esc(url)}" controls autoplay class="max-w-full max-h-[85vh] rounded-xl"></video>` : `<img src="${esc(url)}" class="max-w-full max-h-[85vh] object-contain rounded-xl" alt="Media ulasan">`}`;
    document.body.appendChild(layer);
}
async function fetchProductReviews(productId) {
    const { data, error } = await sb.from('kala_reviews')
      .select('id, user_id, order_id, product_id, reviewer, rating, comment, media_urls, created_at, verified, status, variant')
      .eq('product_id', productId).eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) { console.error('Gagal memuat ulasan', error); return []; }
    return data || [];
}
function filteredReviewRows() {
    let rows = [...reviewState.rows];
    if (reviewState.filter === 'media') rows = rows.filter(r => (r.media_urls || []).length);
    else if (reviewState.filter === '5') rows = rows.filter(r => r.rating === 5);
    else if (reviewState.filter === '4') rows = rows.filter(r => r.rating === 4);
    else if (reviewState.filter === 'low') rows = rows.filter(r => r.rating <= 3);
    if (reviewState.sort === 'high') rows.sort((a,b) => b.rating-a.rating || new Date(b.created_at)-new Date(a.created_at));
    if (reviewState.sort === 'low') rows.sort((a,b) => a.rating-b.rating || new Date(b.created_at)-new Date(a.created_at));
    if (reviewState.sort === 'newest') rows.sort((a,b) => new Date(b.created_at)-new Date(a.created_at));
    return rows;
}
function renderProductReviews() {
    const box = document.getElementById('product-reviews');
    if (!box) return;
    const rows = filteredReviewRows();
    const total = reviewState.rows.length;
    const avg = total ? reviewState.rows.reduce((sum,r)=>sum+r.rating,0)/total : 0;
    const counts = [5,4,3,2,1].map(n => reviewState.rows.filter(r=>r.rating===n).length);
    const pct = n => total ? Math.round(n/total*100) : 0;
    const start = (reviewState.page-1)*REVIEW_PAGE_SIZE;
    const pageRows = rows.slice(start,start+REVIEW_PAGE_SIZE);
    const filters = [['all','Semua'],['media','Dengan Foto/Video'],['5','Rating 5'],['4','Rating 4'],['low','Rating ≤3']];
    box.innerHTML = `
      <section class="pt-5 mt-2 border-t border-neutral-100 space-y-4" aria-label="Ulasan Pembeli">
        <div class="flex items-center justify-between gap-3"><h3 class="text-base sm:text-lg font-extrabold">Ulasan Pembeli</h3><span class="text-[11px] text-neutral-500">${total} ulasan</span></div>
        ${total ? `<div class="grid grid-cols-1 sm:grid-cols-[minmax(110px,0.8fr)_2fr] gap-4 p-4 rounded-2xl bg-surface">
          <div class="text-center sm:text-left"><div class="text-3xl font-extrabold">${avg.toFixed(1)}</div><div>${reviewStars(Math.round(avg))}</div><p class="text-[11px] text-neutral-500 mt-1">${total} ulasan</p></div>
          <div class="space-y-1.5">${[5,4,3,2,1].map((n,i)=>`<div class="flex items-center gap-2 text-[10px]"><span class="w-7 shrink-0">${n}★</span><div class="h-2 flex-1 rounded-full bg-neutral-200 overflow-hidden"><div class="h-full rounded-full bg-amber-400" style="width:${pct(counts[i])}%"></div></div><span class="w-8 text-right text-neutral-500">${pct(counts[i])}%</span></div>`).join('')}</div>
        </div>` : `<p class="p-4 rounded-2xl bg-surface text-sm text-neutral-500 text-center">Belum ada ulasan. Jadilah yang pertama!</p>`}
        <div class="flex flex-col gap-2">
          <div class="flex gap-1.5 overflow-x-auto pb-1">${filters.map(([id,label])=>`<button onclick="setReviewFilter('${id}')" class="shrink-0 px-3 py-2 rounded-full text-[10px] font-bold border ${reviewState.filter===id?'bg-charcoal text-white border-charcoal':'bg-white text-neutral-600 border-neutral-200'}">${label}</button>`).join('')}</div>
          <select onchange="setReviewSort(this.value)" class="self-end text-xs font-bold rounded-xl border border-neutral-200 px-3 py-2 bg-white">
            <option value="newest" ${reviewState.sort==='newest'?'selected':''}>Terbaru</option><option value="high" ${reviewState.sort==='high'?'selected':''}>Rating Tertinggi</option><option value="low" ${reviewState.sort==='low'?'selected':''}>Rating Terendah</option>
          </select>
        </div>
        <div class="space-y-3">${pageRows.length ? pageRows.map(r=>`
          <article class="p-3 sm:p-4 rounded-2xl border border-neutral-100 bg-white">
            <div class="flex items-start justify-between gap-2"><div><p class="text-xs font-extrabold">${esc(maskReviewer(r.reviewer))}</p><p class="text-[10px] text-neutral-400 mt-0.5">${new Date(r.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}</p></div>${r.verified && r.order_id ? `<span class="shrink-0 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full">✓ Pembelian Terverifikasi</span>`:''}</div>
            <div class="mt-2 text-sm">${reviewStars(r.rating)}</div><p class="text-xs sm:text-sm text-neutral-600 mt-2 leading-relaxed whitespace-pre-line">${esc(r.comment)}</p>
            ${r.variant ? `<p class="text-[10px] text-neutral-400 mt-2">Varian: ${esc(r.variant)}</p>`:''}
            ${reviewMediaMarkup(r.media_urls)}
          </article>`).join('') : `<p class="py-5 text-center text-xs text-neutral-500">${total?'Tidak ada ulasan untuk filter ini.':'Belum ada ulasan. Jadilah yang pertama!'}</p>`}</div>
        ${rows.length>REVIEW_PAGE_SIZE?`<div class="flex items-center justify-center gap-3"><button onclick="changeReviewPage(-1)" ${reviewState.page===1?'disabled':''} class="px-3 py-2 rounded-xl border text-xs font-bold disabled:opacity-30">Sebelumnya</button><span class="text-[11px] text-neutral-500">${reviewState.page} / ${Math.ceil(rows.length/REVIEW_PAGE_SIZE)}</span><button onclick="changeReviewPage(1)" ${reviewState.page>=Math.ceil(rows.length/REVIEW_PAGE_SIZE)?'disabled':''} class="px-3 py-2 rounded-xl border text-xs font-bold disabled:opacity-30">Berikutnya</button></div>`:''}
      </section>`;
}
function setReviewFilter(filter) { reviewState.filter=filter; reviewState.page=1; renderProductReviews(); }
function setReviewSort(sort) { reviewState.sort=sort; reviewState.page=1; renderProductReviews(); }
function changeReviewPage(delta) { reviewState.page+=delta; renderProductReviews(); }
async function loadReviews(productId) {
    reviewState = { ...reviewState, productId, filter:'all', sort:'newest', page:1 };
    reviewState.rows = await fetchProductReviews(productId);
    if (state.modalProduct?.id === productId) renderProductReviews();
}
function openReview(orderId, productId) {
    const order = orders.find(o => o.id === orderId);
    const item = order?.items?.find(i => Number(i.productId) === Number(productId));
    if (!order || order.status !== 'selesai' || !item || !currentUser) return showToast('Ulasan hanya tersedia setelah pesanan diterima.');
    openSheet('Tulis Ulasan', `
      <div class="text-xs text-neutral-500">${esc(item.name)} • ${esc(item.color || '')} ${esc(item.size || '')}</div>
      <label class="block text-xs font-bold">Rating <span class="text-red-500">*</span></label>
      <div id="review-stars-input" class="flex gap-2 text-3xl text-neutral-300">${[1,2,3,4,5].map(n=>`<button type="button" onclick="setReviewRating(${n})" aria-label="Rating ${n}" class="review-star" data-rating="${n}">★</button>`).join('')}</div>
      <input type="hidden" id="f-rating" value="0">
      <label class="block text-xs font-bold">Ceritakan pengalamanmu <span class="text-red-500">*</span></label>
      <textarea id="f-comment" rows="4" maxlength="1000" oninput="validateReviewForm()" class="${INPUT}" placeholder="Tulis minimal 10 karakter..."></textarea>
      <label class="block text-xs font-bold">Foto (maks. 5) atau 1 video MP4 (maks. 30 detik)</label>
      <input id="f-review-media" type="file" accept="image/jpeg,image/png,video/mp4" multiple onchange="validateReviewFiles(this)" class="w-full text-xs">
      <p id="review-file-help" class="text-[10px] text-neutral-500">JPG/PNG maks. 5 MB per foto, atau MP4 maks. 30 detik.</p>
      <button id="review-submit" disabled onclick="submitReview(${orderId},${productId})" class="${BUTTON} opacity-40">Kirim Ulasan</button>`);
}
let selectedReviewRating = 0;
function setReviewRating(n) {
    selectedReviewRating=n;
    document.getElementById('f-rating').value=n;
    document.querySelectorAll('.review-star').forEach(el=>el.classList.toggle('text-amber-500',Number(el.dataset.rating)<=n));
    validateReviewForm();
}
function validateReviewFiles(input) {
    const files=[...(input.files||[])], help=document.getElementById('review-file-help');
    let valid=true, message='';
    const videos=files.filter(f=>f.type==='video/mp4'), images=files.filter(f=>['image/jpeg','image/png'].includes(f.type));
    if(files.length!==videos.length+images.length) { valid=false; message='Format hanya JPG, PNG, atau MP4.'; }
    else if(videos.length && (videos.length!==1 || images.length)) { valid=false; message='Pilih 1 video saja atau maksimal 5 foto.'; }
    else if(images.length>5) { valid=false; message='Maksimal 5 foto.'; }
    else if(files.some(f=>f.size>5*1024*1024 && f.type!=='video/mp4')) { valid=false; message='Ukuran setiap foto maksimal 5 MB.'; }
    else if(videos.length && videos[0].size>50*1024*1024) { valid=false; message='Ukuran video maksimal 50 MB.'; }
    if(valid && videos.length) {
      help.textContent='Memeriksa durasi video...'; help.dataset.invalid='1';
      const video=document.createElement('video'); video.preload='metadata'; video.onloadedmetadata=()=>{URL.revokeObjectURL(video.src);if(video.duration>30){help.textContent='Durasi video maksimal 30 detik.';help.dataset.invalid='1';}else{help.textContent='Video siap diunggah.';help.dataset.invalid='0';}validateReviewForm();}; video.onerror=()=>{help.textContent='Video tidak dapat dibaca.';help.dataset.invalid='1';validateReviewForm();}; video.src=URL.createObjectURL(videos[0]);
    } else { help.textContent=message || `${files.length} file dipilih.`; help.dataset.invalid=valid?'0':'1'; }
    validateReviewForm();
}
function validateReviewForm() {
    const button=document.getElementById('review-submit'), comment=document.getElementById('f-comment'), rating=document.getElementById('f-rating');
    if(!button||!comment||!rating)return;
    const files=document.getElementById('f-review-media');
    const valid=Number(rating.value)>0 && comment.value.trim().length>=10 && document.getElementById('review-file-help')?.dataset.invalid!=='1';
    button.disabled=!valid;button.classList.toggle('opacity-40',!valid);
}
async function uploadReviewMedia(orderId, productId, files) {
    const urls=[];
    for(let i=0;i<files.length;i++){
      const file=files[i], ext=file.name.split('.').pop().toLowerCase();
      const path=`${currentUser.id}/${orderId}/${productId}/${Date.now()}-${i}.${ext}`;
      const {error}=await sb.storage.from('kala-review-media').upload(path,file,{upsert:false,contentType:file.type});
      if(error)throw error;
      const {data}=sb.storage.from('kala-review-media').getPublicUrl(path);urls.push(data.publicUrl);
    }
    return urls;
}
async function submitReview(orderId, productId) {
    const order=orders.find(o=>o.id===orderId), item=order?.items?.find(i=>Number(i.productId)===Number(productId));
    const rating=Number(document.getElementById('f-rating')?.value), comment=document.getElementById('f-comment')?.value.trim();
    const files=[...(document.getElementById('f-review-media')?.files||[])];
    if(!order||order.status!=='selesai'||!item||!rating||comment.length<10)return showToast('Lengkapi rating dan ulasan minimal 10 karakter.');
    const button=document.getElementById('review-submit');button.disabled=true;button.textContent='Mengirim...';
    try {
      const media_urls=files.length?await uploadReviewMedia(orderId,productId,files):[];
      const {error}=await sb.from('kala_reviews').insert({
        order_id:orderId,product_id:productId,user_id:currentUser.id,reviewer:profile.full_name||currentUser.email.split('@')[0],
        rating,comment,media_urls,variant:[item.color,item.size].filter(Boolean).join(' - ')
      });
      if(error)throw error;
      await loadOrders();renderProfile();closeSheet();
      showToast('Terima kasih, ulasanmu sudah terkirim');
      if(state.modalProduct?.id===productId)loadReviews(productId);
    } catch(error) { showToast('Gagal mengirim ulasan: '+error.message);button.disabled=false;button.textContent='Kirim Ulasan'; }
}
