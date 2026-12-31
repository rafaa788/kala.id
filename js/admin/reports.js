/* Perhitungan laporan: fungsi murni dari data pesanan, siap dipindah ke query server. */
const orderRevenue = o => o.total - o.shipping; // pendapatan barang, tanpa ongkir
const inRange = (o, from, to) => { const k = dayKey(o.createdAt); return (!from || k >= from) && (!to || k <= to); };

function salesSummary(orders) {
  const paid = orders.filter(o => PAID.includes(o.status));
  const revenue = paid.reduce((a, o) => a + orderRevenue(o), 0);
  return { revenue, count: paid.length, average: paid.length ? revenue / paid.length : 0 };
}

function salesTrend(orders, mode) {
  const weekly = mode === 'mingguan', size = weekly ? 7 : 1, buckets = weekly ? 8 : 14;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return [...Array(buckets)].map((_, i) => {
    const start = new Date(today); start.setDate(start.getDate() - (buckets - i) * size + 1);
    const end = new Date(start); end.setDate(end.getDate() + size - 1);
    const s = salesSummary(orders.filter(o => inRange(o, dayKey(start), dayKey(end))));
    return { label: start.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), ...s };
  });
}

function productSales(orders, products) {
  const map = new Map(products.map(p => [p.id, { id: p.id, name: p.name, sold: 0, revenue: 0, stock: stockOf(p) }]));
  orders.filter(o => PAID.includes(o.status)).forEach(o => o.items.forEach(i => {
    const row = map.get(i.productId) || map.set(i.productId, { id: i.productId, name: i.name, sold: 0, revenue: 0, stock: 0 }).get(i.productId);
    row.sold += i.qty; row.revenue += i.price * i.qty; // sebelum diskon voucher
  }));
  return [...map.values()].sort((a, b) => b.sold - a.sold || b.revenue - a.revenue);
}

function csv(rows) {
  // awalan ' mencegah isi sel dibaca spreadsheet sebagai rumus
  const cell = v => `"${String(v ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
  return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
}
