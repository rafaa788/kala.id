(() => {
  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "kala_admin_demo_v1";
  const defaultState = {
    owner: "Rafa", email: "", store: {name:"Kala Store",slug:"kala-store",description:"Tempat cerita dan pilihan terbaikmu dimulai.",address:""},
    products: [
      {id:"PRD-001",name:"Essential Everyday Shirt",category:"Fashion",price:149000,stock:24,status:"active",description:"Kemeja basic nyaman untuk aktivitas sehari-hari.",image:""},
      {id:"PRD-002",name:"Canvas Daily Tote",category:"Aksesoris",price:89000,stock:12,status:"active",description:"Tas kanvas minimalis.",image:""},
      {id:"PRD-003",name:"Classic Ribbed Outer",category:"Fashion",price:189000,stock:0,status:"inactive",description:"Outer dengan bahan lembut.",image:""}
    ],
    orders: [
      {id:"KLA-26001",customer:"Nadia Putri",email:"nadia@email.com",date:"2026-12-28",total:238000,status:"Menunggu",method:"Transfer bank"},
      {id:"KLA-26002",customer:"Dimas Pratama",email:"dimas@email.com",date:"2026-12-27",total:149000,status:"Diproses",method:"QRIS"},
      {id:"KLA-26003",customer:"Alya Rahma",email:"alya@email.com",date:"2026-12-26",total:327000,status:"Selesai",method:"E-wallet"},
      {id:"KLA-26004",customer:"Nadia Putri",email:"nadia@email.com",date:"2026-12-25",total:89000,status:"Selesai",method:"Transfer bank"}
    ]
  };
  let state;
  try { state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(defaultState); }
  catch { state = JSON.parse(JSON.stringify(defaultState)); }
  let activeOrderFilter = "all";
  const money = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const toast = msg => { $("toast").textContent=msg; $("toast").classList.add("show"); setTimeout(()=>$("toast").classList.remove("show"),2600); };
  const initials = s => (s||"K").trim().charAt(0).toUpperCase();
  const statusClass = s => String(s).toLowerCase().replace(/\s/g,"");
  function refreshIdentity(){
    const store=state.store, owner=state.owner||"Pemilik Toko";
    $("sideStoreName").textContent=store.name; $("storeAvatar").textContent=initials(store.name);
    $("profileName").textContent=owner; $("profileInitial").textContent=initials(owner); $("topInitial").textContent=initials(owner);
    $("welcomeName").textContent=owner.split(" ")[0]; $("bannerStoreName").textContent=store.name;
    $("bannerStoreDesc").textContent=store.description||"Tempat cerita dan pilihan terbaikmu dimulai.";
    $("viewStoreLink").href="#"; $("previewName").textContent=store.name; $("previewLogo").textContent=initials(store.name);
    $("previewDesc").textContent=store.description||"Tempat cerita dan pilihan terbaikmu dimulai.";
    $("navProductCount").textContent=state.products.length; $("navOrderCount").textContent=state.orders.filter(o=>o.status==="Menunggu").length;
  }
  function renderOverview(){
    const revenue=state.orders.filter(o=>o.status==="Selesai").reduce((a,o)=>a+o.total,0);
    $("statRevenue").textContent=money(revenue); $("chartRevenue").textContent=money(revenue);
    $("statOrders").textContent=state.orders.length; $("statProducts").textContent=state.products.filter(p=>p.status==="active").length;
    $("statCustomers").textContent=new Set(state.orders.map(o=>o.email||o.customer)).size;
    const latest=[...state.orders].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
    $("recentOrders").innerHTML=latest.length?`<div class="table-scroll"><table><thead><tr><th>ID PESANAN</th><th>PELANGGAN</th><th>TANGGAL</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>${latest.map(orderRow).join("")}</tbody></table></div>`:`<div class="empty-state"><b>Belum ada pesanan</b><p>Pesanan pelanggan akan muncul di sini.</p></div>`;
  }
  function orderRow(o){return `<tr><td><b>${esc(o.id)}</b></td><td>${esc(o.customer)}</td><td>${esc(o.date)}</td><td><b>${money(o.total)}</b></td><td><span class="status-badge ${statusClass(o.status)}">${esc(o.status)}</span></td></tr>`}
  function renderProducts(){
    const q=$("productSearch").value.toLowerCase(), f=$("productFilter").value;
    const rows=state.products.filter(p=>(p.name.toLowerCase().includes(q)||p.category.toLowerCase().includes(q))&&(f==="all"||p.status===f));
    $("productsBody").innerHTML=rows.map(p=>`<tr><td><div class="product-cell"><div class="product-thumb">${p.image?`<img src="${esc(p.image)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:9px">`:"✳"}</div><div><b>${esc(p.name)}</b><small>${esc(p.id)}</small></div></div></td><td>${esc(p.category)}</td><td><b>${money(p.price)}</b></td><td>${p.stock}</td><td><span class="status-badge ${p.status}">${p.status==="active"?"Aktif":"Nonaktif"}</span></td><td><div class="row-actions"><button class="small-action" data-edit="${p.id}">Edit</button><button class="small-action" data-delete="${p.id}">Hapus</button></div></td></tr>`).join("");
    $("productEmpty").hidden=rows.length>0;
  }
  function renderOrders(){
    const rows=state.orders.filter(o=>activeOrderFilter==="all"||o.status===activeOrderFilter).sort((a,b)=>b.date.localeCompare(a.date));
    $("ordersBody").innerHTML=rows.map(o=>`<tr><td><b>${esc(o.id)}</b></td><td>${esc(o.customer)}<small style="display:block;color:#aaa;margin-top:3px">${esc(o.email)}</small></td><td>${esc(o.date)}</td><td><b>${money(o.total)}</b></td><td><span class="status-badge ${statusClass(o.status)}">${esc(o.status)}</span></td><td><select class="order-status-select" data-order="${o.id}" aria-label="Ubah status pesanan">${["Menunggu","Diproses","Dikirim","Selesai","Dibatalkan"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("");
    $("orderEmpty").hidden=rows.length>0;
  }
  function renderCustomers(){
    const map=new Map(); state.orders.forEach(o=>{const key=o.email||o.customer;const c=map.get(key)||{name:o.customer,email:o.email||"-",count:0,total:0};c.count++;c.total+=o.total;map.set(key,c)});
    const arr=[...map.values()]; $("customerTotal").textContent=arr.length; $("repeatCustomers").textContent=arr.filter(c=>c.count>1).length;
    $("customersBody").innerHTML=arr.map(c=>`<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.email)}</td><td>${c.count}</td><td><b>${money(c.total)}</b></td></tr>`).join("")||`<tr><td colspan="4">Belum ada data pelanggan.</td></tr>`;
  }
  function renderFinance(){
    const completed=state.orders.filter(o=>o.status==="Selesai"), revenue=completed.reduce((a,o)=>a+o.total,0);
    $("financeRevenue").textContent=money(revenue); $("financeCompleted").textContent=completed.length;
    $("financeAverage").textContent=money(completed.length?revenue/completed.length:0);
    $("financePending").textContent=state.orders.filter(o=>!["Selesai","Dibatalkan"].includes(o.status)).length;
    $("financeBody").innerHTML=[...state.orders].sort((a,b)=>b.date.localeCompare(a.date)).map(o=>`<tr><td><b>${esc(o.id)}</b></td><td>${esc(o.customer)}</td><td>${esc(o.date)}</td><td>${esc(o.method||"-")}</td><td><b>${money(o.total)}</b></td><td><span class="status-badge ${statusClass(o.status)}">${esc(o.status)}</span></td></tr>`).join("")||`<tr><td colspan="6">Belum ada transaksi.</td></tr>`;
  }
  function renderAll(){refreshIdentity();renderOverview();renderProducts();renderOrders();renderCustomers();renderFinance();}
  function showPage(name){
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
    const active=document.querySelector(`.nav-item[data-page="${name}"]`);
    $("breadcrumbPage").textContent=active?active.textContent.trim():name;
    $("sidebar").classList.remove("open"); window.scrollTo({top:0,behavior:"smooth"});
  }
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));
  $("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("notificationButton").addEventListener("click",()=>toast("Belum ada notifikasi baru."));
  $("profileButton").addEventListener("click",()=>showPage("settings"));
  $("productSearch").addEventListener("input",renderProducts); $("productFilter").addEventListener("change",renderProducts);
  document.querySelectorAll(".order-tab").forEach(b=>b.addEventListener("click",()=>{activeOrderFilter=b.dataset.status;document.querySelectorAll(".order-tab").forEach(x=>x.classList.toggle("active",x===b));renderOrders()}));
  $("ordersBody").addEventListener("change",e=>{const id=e.target.dataset.order;if(!id)return;const o=state.orders.find(x=>x.id===id);if(o){o.status=e.target.value;save();renderAll();toast("Status pesanan diperbarui.")}});
  const modal=$("productModal"); const closeModal=()=>modal.classList.remove("open");
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModal)); modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
  function openProduct(p){
    $("productForm").reset(); $("editProductId").value=p?.id||""; $("modalTitle").textContent=p?"Edit produk":"Tambah produk";
    if(p){$("productName").value=p.name;$("productCategory").value=p.category;$("productPrice").value=p.price;$("productStock").value=p.stock;$("productStatus").value=p.status;$("productImage").value=p.image||"";$("productDescription").value=p.description||""}
    modal.classList.add("open");
  }
  $("addProductBtn").addEventListener("click",()=>openProduct());
  document.querySelectorAll('[data-action="add-product"]').forEach(b=>b.addEventListener("click",()=>openProduct()));
  $("productsBody").addEventListener("click",e=>{
    const edit=e.target.dataset.edit, del=e.target.dataset.delete;
    if(edit)openProduct(state.products.find(p=>p.id===edit));
    if(del&&confirm("Hapus produk ini dari katalog?")){state.products=state.products.filter(p=>p.id!==del);save();renderAll();toast("Produk berhasil dihapus.")}
  });
  $("productForm").addEventListener("submit",e=>{
    e.preventDefault();const id=$("editProductId").value;
    const item={id:id||"PRD-"+Date.now().toString().slice(-7),name:$("productName").value.trim(),category:$("productCategory").value,price:Number($("productPrice").value),stock:Number($("productStock").value),status:$("productStatus").value,image:$("productImage").value.trim(),description:$("productDescription").value.trim()};
    if(id){state.products=state.products.map(p=>p.id===id?item:p)}else state.products.unshift(item);
    save();renderAll();closeModal();toast(id?"Produk diperbarui.":"Produk berhasil ditambahkan.");
  });
  function fillStoreForm(){ $("inputStoreName").value=state.store.name;$("inputStoreSlug").value=state.store.slug;$("inputStoreDesc").value=state.store.description;$("inputOwner").value=state.owner;$("inputEmail").value=state.email;$("inputAddress").value=state.store.address||""; }
  $("storeForm").addEventListener("submit",e=>{e.preventDefault();state.store={name:$("inputStoreName").value.trim(),slug:$("inputStoreSlug").value.trim().toLowerCase(),description:$("inputStoreDesc").value.trim(),address:$("inputAddress").value.trim()};state.owner=$("inputOwner").value.trim();state.email=$("inputEmail").value.trim();save();renderAll();toast("Informasi toko berhasil disimpan.")});
  $("settingsOwner").value=state.owner;
  $("saveSettings").addEventListener("click",()=>{state.owner=$("settingsOwner").value.trim()||"Pemilik Toko";save();renderAll();fillStoreForm();toast("Profil berhasil disimpan.")});
  $("resetData").addEventListener("click",()=>{if(confirm("Yakin ingin menghapus seluruh data demo dan mengembalikan data awal?")){state=JSON.parse(JSON.stringify(defaultState));save();fillStoreForm();$("settingsOwner").value=state.owner;renderAll();toast("Data demo direset.")}});
  $("exportFinance").addEventListener("click",()=>{const rows=[["ID Transaksi","Pelanggan","Tanggal","Metode","Nominal","Status"],...state.orders.map(o=>[o.id,o.customer,o.date,o.method||"",o.total,o.status])];const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="kala-riwayat-transaksi.csv";a.click();URL.revokeObjectURL(a.href)});
  fillStoreForm();renderAll();
})();