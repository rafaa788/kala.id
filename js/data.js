/* ============================================
   KALA.ID — STATIC DATA
   (Nanti diganti fetch dari Supabase)
   ============================================ */

const HERO_SLIDES = [
    {
        badge: 'KOLEKSI AKHIR TAHUN',
        title: 'Gaya Minimalis,\nPotongan Sempurna',
        subtitle: 'Diskon hingga 50% untuk essential wear pilihan.',
        cta: 'Belanja Sekarang',
        image: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=900&q=80',
        filter: 'Semua'
    },
    {
        badge: 'FLASH SALE HARI INI',
        title: 'Outer & Jaket\nMulai Rp 199rb',
        subtitle: 'Stok terbatas! Gunakan voucher KALA20 di keranjang.',
        cta: 'Cek Promo',
        image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80',
        filter: 'Outer'
    },
    {
        badge: 'LINEN SERIES TERBARU',
        title: 'Sejuk & Elegan\nUntuk Iklim Tropis',
        subtitle: '100% katun linen premium, jatuh rapi & nyaman.',
        cta: 'Lihat Koleksi',
        image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80',
        filter: 'Wanita'
    }
];

const CATEGORIES = [
    { name: 'Semua', icon: 'layout-grid' },
    { name: 'Pria', icon: 'shirt' },
    { name: 'Wanita', icon: 'sparkles' },
    { name: 'Outer', icon: 'coat-hanger' },
    { name: 'Celana', icon: 'scissors' },
    { name: 'Aksesoris', icon: 'shopping-bag' },
    { name: 'Sepatu', icon: 'footprints' }
];

const SORT_OPTIONS = [
    { id: 'populer', label: 'Terpopuler' },
    { id: 'terbaru', label: 'Terbaru' },
    { id: 'termurah', label: 'Termurah' },
    { id: 'rating', label: 'Rating Tertinggi' }
];

const PRODUCTS = [
    {
        id: 1,
        name: 'Kemeja Linen Relaxed Fit',
        category: 'Pria',
        price: 189000,
        originalPrice: 299000,
        rating: 4.9,
        sold: 1240,
        isNew: true,
        flashSale: true,
        stockSold: 18,
        stockTotal: 20,
        image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=80',
        description: 'Kemeja berbahan katun linen breathable yang sejuk dan rapi sepanjang hari. Potongan relaxed modern yang mudah dipadukan dengan chino maupun celana pendek.',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
            { name: 'Putih Tulang', hex: '#F3EFE6' },
            { name: 'Terakota', hex: '#C84B31' },
            { name: 'Arang', hex: '#262626' }
        ]
    },
    {
        id: 2,
        name: 'Jaket Harrington Kanvas',
        category: 'Outer',
        price: 349000,
        originalPrice: 549000,
        rating: 4.8,
        sold: 842,
        isNew: true,
        flashSale: true,
        stockSold: 15,
        stockTotal: 20,
        image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80',
        description: 'Jaket luar ikonik berbahan kanvas twill tebal dengan furing katun halus. Dilengkapi resleting logam YKK dan saku tersembunyi di bagian dalam.',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
            { name: 'Hitam', hex: '#1B1B1B' },
            { name: 'Zaitun', hex: '#555E4B' },
            { name: 'Cokelat Tua', hex: '#5B4636' }
        ]
    },
    {
        id: 3,
        name: 'Blus Pleats Minimalis',
        category: 'Wanita',
        price: 159000,
        originalPrice: 249000,
        rating: 4.9,
        sold: 960,
        isNew: true,
        flashSale: true,
        stockSold: 17,
        stockTotal: 20,
        image: 'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=700&q=80',
        description: 'Blus lembut dengan aksen lipit halus yang memberi siluet anggun tanpa usaha. Tidak mudah kusut dan ideal untuk ngantor maupun hangout.',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
            { name: 'Krem', hex: '#E8DACB' },
            { name: 'Terakota', hex: '#C84B31' },
            { name: 'Hitam', hex: '#1A1A1A' }
        ]
    },
    {
        id: 4,
        name: 'Celana Wide Leg Chino',
        category: 'Celana',
        price: 229000,
        originalPrice: 329000,
        rating: 4.8,
        sold: 615,
        isNew: false,
        flashSale: true,
        stockSold: 12,
        stockTotal: 20,
        image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80',
        description: 'Celana potongan lebar yang memberikan ruang gerak maksimal dengan bahan twill katun stretch premium yang awet dan tidak mudah pudar.',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
            { name: 'Khaki', hex: '#B9A389' },
            { name: 'Hitam', hex: '#1F1F1F' },
            { name: 'Abu Tua', hex: '#4A4E54' }
        ]
    },
    {
        id: 5,
        name: 'Kaos Oversize Heavyweight',
        category: 'Pria',
        price: 129000,
        originalPrice: 179000,
        rating: 4.7,
        sold: 2150,
        isNew: false,
        flashSale: false,
        image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80',
        description: 'Kaos potongan boxy berbahan katun combed 20s yang tebal namun tetap adem. Kerah rib kokoh yang tidak mudah melar setelah dicuci.',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
            { name: 'Putih', hex: '#F5F5F5' },
            { name: 'Arang', hex: '#2B2B2B' },
            { name: 'Moka', hex: '#7A5C48' }
        ]
    },
    {
        id: 6,
        name: 'Cardigan Rajut Premium',
        category: 'Wanita',
        price: 219000,
        originalPrice: 319000,
        rating: 4.9,
        sold: 730,
        isNew: true,
        flashSale: false,
        image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80',
        description: 'Cardigan rajut lembut bertekstur rapat dengan kancing warna senada. Nyaman sebagai luaran di ruangan ber-AC atau sore hari.',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
            { name: 'Cokelat Susu', hex: '#A68971' },
            { name: 'Krem', hex: '#EFE9DE' },
            { name: 'Hitam', hex: '#1A1A1A' }
        ]
    },
    {
        id: 7,
        name: 'Tote Bag Kanvas Minimalis',
        category: 'Aksesoris',
        price: 119000,
        originalPrice: 159000,
        rating: 4.8,
        sold: 1480,
        isNew: false,
        flashSale: false,
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=700&q=80',
        description: 'Tote bag kanvas 14oz yang kokoh dengan kompartemen laptop 14 inci dan saku dalam berresleting untuk menyimpan dompet & kunci.',
        sizes: ['All Size'],
        colors: [
            { name: 'Natural', hex: '#E5DCCB' },
            { name: 'Hitam', hex: '#1F1F1F' }
        ]
    },
    {
        id: 8,
        name: 'Sneakers Kanvas Retro',
        category: 'Sepatu',
        price: 289000,
        originalPrice: 399000,
        rating: 4.9,
        sold: 890,
        isNew: true,
        flashSale: false,
        image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=700&q=80',
        description: 'Sneakers low-top dengan sol vulkanisir fleksibel dan insole empuk memory foam. Desain bersih yang masuk dengan segala outfit.',
        sizes: ['39', '40', '41', '42', '43'],
        colors: [
            { name: 'Putih/Gum', hex: '#EFECE6' },
            { name: 'Hitam', hex: '#1F1F1F' }
        ]
    }
];