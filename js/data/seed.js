/* DATA SIMULASI, hanya untuk mode demo. Tidak pernah ditulis ke Supabase. */
function seedDemo() {
  const img = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=700&q=80`;
  const CARE = 'Cuci dengan air dingin, jangan pakai pemutih, jemur di tempat teduh, setrika suhu rendah.';
  const TOP = 'S: dada 50 cm, panjang 68 cm\nM: dada 52 cm, panjang 70 cm\nL: dada 55 cm, panjang 72 cm\nXL: dada 58 cm, panjang 74 cm';
  const PANTS = 'S: pinggang 72 cm, panjang 98 cm\nM: pinggang 76 cm, panjang 100 cm\nL: pinggang 82 cm, panjang 102 cm\nXL: pinggang 88 cm, panjang 104 cm';
  const SHOES = '39: 24,5 cm\n40: 25 cm\n41: 26 cm\n42: 26,5 cm\n43: 27,5 cm';
  const SZ = ['S', 'M', 'L', 'XL'];
  const rows = [
    ['Kemeja Linen Relaxed Fit', 'Pria', 189000, 299000, true, '1596755094514-f87e34085b2c', 'Katun linen', TOP, SZ, [['Putih Tulang', '#F3EFE6'], ['Terakota', '#C84B31'], ['Arang', '#262626']], 'Kemeja katun linen yang sejuk dengan potongan relaxed.'],
    ['Jaket Harrington Kanvas', 'Outer', 349000, 549000, true, '1551028719-00167b16eac5', 'Kanvas twill, furing katun', TOP, SZ, [['Hitam', '#1B1B1B'], ['Zaitun', '#555E4B']], 'Jaket kanvas twill tebal dengan resleting logam dan saku dalam.'],
    ['Blus Pleats Minimalis', 'Wanita', 159000, 249000, true, '1564257631407-4deb1f99d992', 'Polikatun', TOP, SZ, [['Krem', '#E8DACB'], ['Hitam', '#1A1A1A']], 'Blus lembut dengan lipit halus, tidak mudah kusut.'],
    ['Celana Wide Leg Chino', 'Celana', 229000, 329000, true, '1624378439575-d8705ad7ae80', 'Twill katun stretch', PANTS, SZ, [['Khaki', '#B9A389'], ['Hitam', '#1F1F1F']], 'Celana potongan lebar yang leluasa untuk bergerak.'],
    ['Kaos Oversize Heavyweight', 'Pria', 129000, 179000, false, '1521572163474-6864f9cf17ab', 'Katun combed 20s', TOP, SZ, [['Putih', '#F5F5F5'], ['Arang', '#2B2B2B']], 'Kaos boxy tebal namun adem dengan kerah rib.'],
    ['Cardigan Rajut Premium', 'Wanita', 219000, 319000, false, '1434389677669-e08b4cac3105', 'Rajut akrilik halus', TOP, SZ, [['Cokelat Susu', '#A68971'], ['Krem', '#EFE9DE']], 'Cardigan rajut rapat dengan kancing senada.'],
    ['Tote Bag Kanvas Minimalis', 'Aksesoris', 119000, 159000, false, '1544816155-12df9643f363', 'Kanvas 14 oz', 'Lebar 38 cm, tinggi 40 cm, muat laptop 14 inci', ['All Size'], [['Natural', '#E5DCCB'], ['Hitam', '#1F1F1F']], 'Tote bag kokoh dengan kompartemen laptop.'],
    ['Sneakers Kanvas Retro', 'Sepatu', 289000, 399000, false, '1549298916-b41d501d3772', 'Kanvas, sol karet vulkanisir', SHOES, ['39', '40', '41', '42', '43'], [['Putih/Gum', '#EFECE6'], ['Hitam', '#1F1F1F']], 'Sneakers low-top dengan insole memory foam.']
  ];
  let vid = 0;
  const products = rows.map((r, i) => {
    const [name, category, price, originalPrice, flash, photo, material, sizeGuide, sizes, colors, description] = r;
    return {
      id: i + 1, name, category, price, originalPrice, flashPrice: flash ? Math.round(price * 0.9 / 1000) * 1000 : null, flashSale: flash,
      active: true, isNew: i < 3, sold: 0, image: img(photo), images: [], description, material, care: CARE, sizeGuide,
      variants: colors.flatMap(([color, hex], c) => sizes.map((size, s) => ({
        id: ++vid, color, hex, size, extra: size === 'XL' ? 10000 : 0,
        stock: i === 7 && c === 1 && s === 0 ? 0 : 3 + ((i + c + s) % 6)
      })))
    };
  });

  const users = [{ id: 'demo-user', email: 'contoh@kala.id', password: 'contoh123', name: 'Pembeli Contoh' }];
  const recipient = { name: 'Pembeli Contoh', phone: '081234567890', address: 'Jalan Contoh No. 1, Sukatani', city: 'Depok', postal: '16454' };
  const orders = [];
  const STAT = ['selesai', 'selesai', 'selesai', 'dikirim', 'dikemas', 'belum_bayar', 'batal'];
  for (let i = 0; i < 40; i++) {
    const p = products[(i * 3 + (i % 5 === 0 ? 0 : 1)) % products.length], v = p.variants[i % p.variants.length];
    const at = new Date(Date.now() - (39 - i) * 0.75 * 864e5 - 36e5).toISOString();
    const qty = 1 + (i % 3 === 0), price = p.price + v.extra, subtotal = price * qty;
    const status = i < 25 ? 'selesai' : STAT[i % STAT.length];
    orders.push({
      id: i + 1, userId: i % 8 === 0 ? 'demo-user' : 'sim-' + (i % 9), email: i % 8 === 0 ? 'contoh@kala.id' : `simulasi${i % 9}@example.com`,
      items: [{ productId: p.id, variantId: v.id, name: p.name, price, qty, size: v.size, color: v.color }],
      subtotal, discount: 0, shipping: subtotal >= 350000 ? 0 : 15000, total: subtotal + (subtotal >= 350000 ? 0 : 15000), voucher: null,
      recipient: i % 8 === 0 ? recipient : { ...recipient, name: 'Simulasi ' + (i % 9) },
      payment: CONFIG.PAYMENTS[i % 4], status, createdAt: at, history: [{ status, at }]
    });
    if (status !== 'batal') p.sold += qty;
  }
  const notes = ['Bahannya nyaman dan jahitannya rapi.', 'Ukuran pas sesuai panduan.', 'Warna sedikit beda dari foto, tapi masih bagus.', 'Pengiriman cepat, barang aman.'];
  const reviews = orders.filter(o => o.status === 'selesai' && o.userId !== 'demo-user').slice(0, 12).map((o, i) => ({
    id: i + 1, orderId: o.id, productId: o.items[0].productId, userId: o.userId, reviewer: 'Contoh (simulasi) ' + (i + 1),
    rating: [5, 4, 5, 3, 5, 4][i % 6], comment: notes[i % 4], media: [], hidden: false, createdAt: o.createdAt
  }));
  return {
    products, users, orders, reviews, profiles: {}, userData: {}, session: null, seq: 100,
    settings: { storeName: 'Kala.id', flashEndsAt: new Date(Date.now() + 5 * 36e5).toISOString(), shippingCost: 15000, freeShippingMin: 350000 }
  };
}
