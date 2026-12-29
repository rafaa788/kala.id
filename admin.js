(async () => {
  const $ = (id) => document.getElementById(id);
  const money = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = msg => { $("toast").textContent=msg; $("toast").classList.add("show"); setTimeout(()=>$("toast").classList.remove("show"),3500); };
  const initials = s => (s||"K").trim().charAt(0).toUpperCase();
  const STATUS = { belum_bayar:"Menunggu", dikemas:"Diproses", dikirim:"Dikirim", selesai:"Selesai", batal:"Dibatalkan" };
  const DESC = "Tempat cerita dan pilihan terbaikmu dimulai.";

  let sb, user, store = null, products = [], orders = [], activeOrderFilter = "all";

  try {
    sb = await initSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { location.href = "kala-login.html?next=admin"; return; }
    user = session.user;
  } catch (e) {
    toast("Tidak bisa terhubung ke server.");
    return;
  }

  async function load() {
    const s = await sb.from("kala_stores").select("*").eq("owner_id", user.id).maybeSingle();
    if (s.error) throw s.error;
    store = s.data;
    if (!store) return;
    const [p, o] = await Promise.all([
      sb.from("kala_products").select("*").eq("store_id", store.id).order("id", { ascending: false }),
      sb.from("kala_orders").select("*").eq("store_id", store.id).order("id", { ascending: false })
    ]);
    if (p.error) throw p.error;
    if (o.error) throw o.error;
    products = p.data;
    orders = o.data;
  }

  const ownerName = () => store?.owner_name || user.user_metadata?.full_name || user.email.split("@")[0];
  const revenueOf = o => o.total - o.shipping;
  const dateOf = o => new Date(o.created_at).toLocaleDateString("sv-SE");
  const badge = o => `<span class="status-badge ${STATUS[o.status].toLowerCase()}">${STATUS[o.status]}</span>`;
  const customer = o => o.customer_name || "Pembeli";

  function refreshIdentity() {
    const name = store?.name || "Belum ada toko", owner = ownerName();
    $("sideStoreName").textContent = name; $("storeAvatar").textContent = initials(name);
    $("profileName").textContent = owner; $("profileInitial").textContent = initials(owner); $("topInitial").textContent = initials(owner);
    $("welcomeName").textContent = owner.split(" ")[0]; $("bannerStoreName").textContent = name;
    $("bannerStoreDesc").textContent = store?.description || DESC;
    $("viewStoreLink").href = store ? `index.html?toko=${encodeURIComponent(store.slug)}` : "#";
    $("previewName").textContent = name; $("previewLogo").textContent = initials(name);
    $("previewDesc").textContent = store?.description || DESC;
    const waiting = orders.filter(o => o.status === "dikemas").length;
    $("navProductCount").textContent = products.length; $("navOrderCount").textContent = waiting;
    $("notificationButton").querySelector("b").textContent = waiting;
  }

  function renderChart() {
    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
    const values = days.map(d => orders.filter(o => o.status === "selesai" && dateOf(o) === d.toLocaleDateString("sv-SE"))
      .reduce((a, o) => a + revenueOf(o), 0));
    const max = Math.max(...values, 100000);
    const line = values.map((v, i) => `${i ? "L" : "M"}${i * 620 / 6} ${185 - v / max * 175}`).join(" ");
    const paths = document.querySelectorAll(".sales-chart > path");
    paths[0].setAttribute("d", `${line} L620 190 L0 190Z`);
    paths[1].setAttribute("d", line);
    document.querySelector(".y-labels").innerHTML = [1, .75, .5, .25, 0].map(f => `<span>${Math.round(max * f / 1000)} rb</span>`).join("");
    document.querySelector(".x-labels").innerHTML = days.map(d => `<span>${d.toLocaleDateString("id-ID", { weekday: "short" })}</span>`).join("");
    $("chartRevenue").textContent = money(values.reduce((a, v) => a + v, 0));
  }

  function renderOverview() {
    $("statRevenue").textContent = money(orders.filter(o => o.status === "selesai").reduce((a, o) => a + revenueOf(o), 0));
    $("statOrders").textContent = orders.length;
    $("statProducts").textContent = products.filter(p => p.is_active).length;
    $("statCustomers").textContent = new Set(orders.map(o => o.user_id)).size;
    const latest = orders.slice(0, 4);
    $("recentOrders").innerHTML = latest.length
      ? `<div class="table-scroll"><table><thead><tr><th>ID PESANAN</th><th>PELANGGAN</th><th>TANGGAL</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>${latest.map(o =>
          `<tr><td><b>KALA-${o.id}</b></td><td>${esc(customer(o))}</td><td>${dateOf(o)}</td><td><b>${money(o.total)}</b></td><td>${badge(o)}</td></tr>`).join("")}</tbody></table></div>`
      : `<div class="empty-state"><b>Belum ada pesanan</b><p>Pesanan pelanggan akan muncul di sini.</p></div>`;
    renderChart();
  }

  function renderProducts() {
    const q = $("productSearch").value.toLowerCase(), f = $("productFilter").value;
    const rows = products.filter(p => (p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      && (f === "all" || (f === "active") === p.is_active));
    $("productsBody").innerHTML = rows.map(p => `<tr><td><div class="product-cell"><div class="product-thumb">${p.image ? `<img src="${esc(p.image)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:9px">` : "✳"}</div><div><b>${esc(p.name)}</b><small>PRD-${p.id}</small></div></div></td><td>${esc(p.category)}</td><td><b>${money(p.price)}</b></td><td>${p.stock}</td><td><span class="status-badge ${p.is_active ? "active" : "inactive"}">${p.is_active ? "Aktif" : "Nonaktif"}</span></td><td><div class="row-actions"><button class="small-action" data-edit="${p.id}">Edit</button><button class="small-action" data-delete="${p.id}">Hapus</button></div></td></tr>`).join("");
    $("productEmpty").hidden = rows.length > 0;
  }

  // Penjual hanya bisa mengirim atau membatalkan; "Selesai" dikonfirmasi pembeli
  function actions(o) {
    const next = o.status === "dikemas" ? ["dikirim", "batal"] : o.status === "belum_bayar" ? ["batal"] : [];
    if (!next.length) return "—";
    return `<select class="order-status-select" data-order="${o.id}" aria-label="Ubah status pesanan"><option value="">Ubah status</option>${next.map(s => `<option value="${s}">${STATUS[s]}</option>`).join("")}</select>`;
  }

  function renderOrders() {
    const rows = orders.filter(o => activeOrderFilter === "all" || STATUS[o.status] === activeOrderFilter);
    $("ordersBody").innerHTML = rows.map(o => `<tr><td><b>KALA-${o.id}</b><small style="display:block">${o.items.map(i => `${esc(i.name)} (${esc(i.size)}) ×${i.qty}`).join("<br>")}</small></td><td>${esc(customer(o))}<small style="display:block">${esc(o.customer_email)}<br>${esc(o.address)}</small></td><td>${dateOf(o)}</td><td><b>${money(o.total)}</b></td><td>${badge(o)}</td><td>${actions(o)}</td></tr>`).join("");
    $("orderEmpty").hidden = rows.length > 0;
  }

  function renderCustomers() {
    const map = new Map();
    orders.filter(o => o.status !== "batal").forEach(o => {
      const c = map.get(o.user_id) || { name: customer(o), email: o.customer_email || "-", count: 0, total: 0 };
      c.count++; c.total += o.total; map.set(o.user_id, c);
    });
    const list = [...map.values()];
    $("customerTotal").textContent = list.length; $("repeatCustomers").textContent = list.filter(c => c.count > 1).length;
    $("customersBody").innerHTML = list.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.email)}</td><td>${c.count}</td><td><b>${money(c.total)}</b></td></tr>`).join("") || `<tr><td colspan="4">Belum ada data pelanggan.</td></tr>`;
  }

  function renderFinance() {
    const done = orders.filter(o => o.status === "selesai"), revenue = done.reduce((a, o) => a + revenueOf(o), 0);
    $("financeRevenue").textContent = money(revenue); $("financeCompleted").textContent = done.length;
    $("financeAverage").textContent = money(done.length ? revenue / done.length : 0);
    $("financePending").textContent = orders.filter(o => !["selesai", "batal"].includes(o.status)).length;
    $("financeBody").innerHTML = orders.map(o => `<tr><td><b>KALA-${o.id}</b></td><td>${esc(customer(o))}</td><td>${dateOf(o)}</td><td>${esc(o.payment)}</td><td><b>${money(o.total)}</b></td><td>${badge(o)}</td></tr>`).join("") || `<tr><td colspan="6">Belum ada transaksi.</td></tr>`;
  }

  function renderAll() { refreshIdentity(); renderOverview(); renderProducts(); renderOrders(); renderCustomers(); renderFinance(); }
  async function refresh() {
    try { await load(); renderAll(); }
    catch (e) { toast("Gagal memuat: " + e.message); }
  }

  function showPage(name) {
    if (!store && !["store", "settings"].includes(name)) { toast("Isi data toko dulu, lalu Simpan."); name = "store"; }
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === "page-" + name));
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === name));
    const active = document.querySelector(`.nav-item[data-page="${name}"]`);
    $("breadcrumbPage").textContent = active ? active.textContent.trim() : name;
    $("sidebar").classList.remove("open"); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function fillStoreForm() {
    $("inputStoreName").value = store?.name || ""; $("inputStoreSlug").value = store?.slug || "";
    $("inputStoreDesc").value = store?.description || ""; $("inputOwner").value = ownerName();
    $("inputEmail").value = store?.email || user.email; $("inputAddress").value = store?.address || "";
    $("settingsOwner").value = ownerName();
  }

  async function saveStore(changes) {
    const query = store
      ? sb.from("kala_stores").update(changes).eq("id", store.id)
      : sb.from("kala_stores").insert(changes);
    const { error } = await query;
    if (error) return toast(error.code === "23505" ? "Username toko sudah dipakai." : "Gagal: " + error.message);
    const isNew = !store;
    await refresh(); fillStoreForm(); toast("Informasi toko tersimpan.");
    if (isNew) subscribe();
  }

  function subscribe() {
    const filter = `store_id=eq.${store.id}`;
    sb.channel("kala-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "kala_orders", filter }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "kala_products", filter }, refresh)
      .subscribe();
  }

  const modal = $("productModal");
  const closeModal = () => modal.classList.remove("open");
  function openProduct(p) {
    if (!store) return showPage("store");
    $("productForm").reset(); $("editProductId").value = p?.id || ""; $("modalTitle").textContent = p ? "Edit produk" : "Tambah produk";
    if (p) {
      $("productName").value = p.name; $("productCategory").value = p.category; $("productPrice").value = p.price;
      $("productStock").value = p.stock; $("productStatus").value = p.is_active ? "active" : "inactive";
      $("productImage").value = p.image || ""; $("productDescription").value = p.description || "";
    }
    modal.classList.add("open");
  }

  document.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.goto)));
  $("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("notificationButton").addEventListener("click", () => showPage("orders"));
  $("profileButton").addEventListener("click", () => showPage("settings"));
  $("productSearch").addEventListener("input", renderProducts);
  $("productFilter").addEventListener("change", renderProducts);
  document.querySelectorAll(".order-tab").forEach(b => b.addEventListener("click", () => {
    activeOrderFilter = b.dataset.status;
    document.querySelectorAll(".order-tab").forEach(x => x.classList.toggle("active", x === b));
    renderOrders();
  }));
  $("ordersBody").addEventListener("change", async e => {
    const id = e.target.dataset.order, status = e.target.value;
    if (!id || !status) return;
    const { error } = await sb.rpc("kala_seller_action", { p_order: Number(id), p_status: status });
    if (error) toast(error.message); else toast("Status pesanan diperbarui.");
    refresh();
  });
  document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeModal));
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  $("addProductBtn").addEventListener("click", () => openProduct());
  document.querySelectorAll('[data-action="add-product"]').forEach(b => b.addEventListener("click", () => openProduct()));
  $("productsBody").addEventListener("click", async e => {
    const edit = e.target.dataset.edit, del = e.target.dataset.delete;
    if (edit) openProduct(products.find(p => p.id === Number(edit)));
    if (del && confirm("Hapus produk ini dari katalog?")) {
      const { error } = await sb.from("kala_products").delete().eq("id", Number(del));
      if (error) return toast(error.code === "23503" ? "Produk sudah punya ulasan. Ubah jadi Nonaktif saja." : "Gagal: " + error.message);
      toast("Produk dihapus."); refresh();
    }
  });
  $("productForm").addEventListener("submit", async e => {
    e.preventDefault();
    const id = $("editProductId").value;
    const item = {
      name: $("productName").value.trim(), category: $("productCategory").value,
      price: Number($("productPrice").value), stock: Number($("productStock").value),
      is_active: $("productStatus").value === "active",
      image: $("productImage").value.trim(), description: $("productDescription").value.trim()
    };
    const { error } = id
      ? await sb.from("kala_products").update(item).eq("id", Number(id))
      : await sb.from("kala_products").insert({ ...item, store_id: store.id });
    if (error) return toast(error.code === "23514" ? "Jangan pakai tanda < > \" dan URL foto harus https://" : "Gagal: " + error.message);
    closeModal(); toast("Produk tersimpan."); refresh();
  });
  $("storeForm").addEventListener("submit", e => {
    e.preventDefault();
    saveStore({
      name: $("inputStoreName").value.trim(), slug: $("inputStoreSlug").value.trim().toLowerCase(),
      description: $("inputStoreDesc").value.trim(), address: $("inputAddress").value.trim(),
      owner_name: $("inputOwner").value.trim(), email: $("inputEmail").value.trim()
    });
  });
  $("saveSettings").addEventListener("click", () => {
    if (!store) return showPage("store");
    saveStore({ owner_name: $("settingsOwner").value.trim() });
  });
  $("logoutButton").addEventListener("click", async () => { await sb.auth.signOut(); location.href = "kala-login.html?next=admin"; });
  $("exportFinance").addEventListener("click", () => {
    // awalan ' mencegah nama pembeli dibaca Excel sebagai rumus
    const cell = v => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const rows = [["ID Transaksi","Pelanggan","Tanggal","Metode","Nominal","Status"],
      ...orders.map(o => ["KALA-" + o.id, customer(o), dateOf(o), o.payment, o.total, STATUS[o.status]])];
    const blob = new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kala-riwayat-transaksi.csv"; a.click(); URL.revokeObjectURL(a.href);
  });

  await refresh();
  fillStoreForm();
  if (store) subscribe(); else showPage("store");
})();
