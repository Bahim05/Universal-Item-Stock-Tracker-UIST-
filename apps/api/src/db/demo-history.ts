import type { SimulatedMarketplace } from '../adapters/simulator/catalog';
import { addDays, wibDate, wibTime } from '../lib/wib';

/*
 * Riwayat penjualan sintetis untuk akun demo: pesanan harian di dua toko,
 * restok, barang keluar, dan satu pembatalan, mundur HISTORY_DAYS hari.
 * Fungsi murni dengan angka acak berbenih tetap, jadi hasilnya sama setiap
 * kali dan bisa dites tanpa database.
 */

// 14 hari: paket Gratis menampilkan 7, dan upgrade ke Starter membuka
// sisanya.
export const HISTORY_DAYS = 14;

// Rata-rata unit terjual per hari, hanya untuk produk yang tertaut ke toko.
const demand = [
  { sku: 'KOPI-ROB-250', perDay: 2.5, maxPerOrder: 2 },
  { sku: 'KOPI-ARB-250', perDay: 1.5, maxPerOrder: 2 },
  { sku: 'KOPI-SUSU-1L', perDay: 1.2, maxPerOrder: 2 },
  { sku: 'KAOS-HTM-M', perDay: 2, maxPerOrder: 2 },
  { sku: 'KAOS-HTM-L', perDay: 1.5, maxPerOrder: 2 },
  { sku: 'PCH-KRF-250', perDay: 1.2, maxPerOrder: 3 },
  { sku: 'CUP-8OZ-50', perDay: 1, maxPerOrder: 3 },
];

// Jumlah restok sengaja di bawah penjualan sesudahnya, supaya stok tidak
// pernah minus di tengah riwayat.
const manual = [
  { sku: 'KOPI-ROB-250', daysAgo: 9, delta: 12, note: 'Restok dari roastery' },
  { sku: 'KOPI-ROB-250', daysAgo: 4, delta: 12, note: 'Restok dari roastery' },
  { sku: 'KAOS-HTM-M', daysAgo: 9, delta: 8, note: 'Restok dari konveksi' },
  { sku: 'KAOS-HTM-M', daysAgo: 4, delta: 8, note: 'Restok dari konveksi' },
  { sku: 'KOPI-SUSU-1L', daysAgo: 9, delta: 6, note: 'Produksi batch baru' },
  { sku: 'KOPI-SUSU-1L', daysAgo: 4, delta: 6, note: 'Produksi batch baru' },
  { sku: 'KAOS-HTM-L', daysAgo: 6, delta: -1, note: 'Barang cacat jahitan' },
  { sku: 'TOTE-KNVS-NTR', daysAgo: 5, delta: -1, note: 'Sampel untuk reseller' },
  { sku: 'KAOS-HTM-XL', daysAgo: 3, delta: -1, note: 'Dijual langsung di toko' },
  { sku: 'GULA-AREN-500', daysAgo: 2, delta: -2, note: 'Dijual langsung di toko' },
];

// Pesanan hari ini, dikirim lewat webhook seperti pesanan sungguhan.
const todayOrders: TodayOrder[] = [
  { sku: 'KAOS-HTM-M', marketplace: 'shopee', quantity: 2 },
  { sku: 'KOPI-ARB-250', marketplace: 'tokopedia', quantity: 1 },
  { sku: 'PCH-KRF-250', marketplace: 'shopee', quantity: 3 },
];

export type TodayOrder = { sku: string; marketplace: SimulatedMarketplace; quantity: number };

export type DemoEvent = {
  sku: string;
  // Positif = stok bertambah.
  delta: number;
  reason: 'adjustment' | 'manual_in' | 'manual_out' | 'marketplace_order' | 'order_cancelled';
  marketplace: SimulatedMarketplace | null;
  reference: string | null;
  at: Date;
};

// Pembangkit angka acak sederhana (mulberry32) dengan benih tetap.
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/*
 * `finalStock` adalah stok yang diinginkan setelah seluruh riwayat dan
 * pesanan hari ini. Stok awal dihitung mundur dari angka itu.
 */
export function buildDemoHistory(finalStock: { sku: string; stock: number }[], now: Date) {
  const random = seeded(2026);
  const today = wibDate(now);
  const events: DemoEvent[] = [];

  for (let daysAgo = HISTORY_DAYS - 1; daysAgo >= 1; daysAgo--) {
    const date = addDays(today, -daysAgo);
    // Akhir pekan lebih ramai.
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
    for (const product of demand) {
      let remaining = Math.floor(product.perDay * (weekend ? 1.4 : 1) + random());
      while (remaining > 0) {
        const quantity = Math.min(remaining, 1 + Math.floor(random() * product.maxPerOrder));
        remaining -= quantity;
        const marketplace = random() < 0.6 ? 'shopee' : 'tokopedia';
        const at = wibTime(date, 8 + Math.floor(random() * 13), Math.floor(random() * 60));
        const code = Math.floor(random() * 0xffffffff)
          .toString(16)
          .toUpperCase()
          .padStart(8, '0');
        events.push({
          sku: product.sku,
          delta: -quantity,
          reason: 'marketplace_order',
          marketplace,
          reference: `${date.slice(2).replaceAll('-', '')}${code}`,
          at,
        });
      }
    }
  }

  // Satu pesanan Tokopedia tiga hari lalu dibatalkan pembeli.
  const cancelledDay = addDays(today, -3);
  const cancelled = events.find(
    (e) => e.marketplace === 'tokopedia' && wibDate(e.at) === cancelledDay,
  );
  if (cancelled) {
    events.push({
      ...cancelled,
      delta: -cancelled.delta,
      reason: 'order_cancelled',
      at: new Date(cancelled.at.getTime() + 60 * 60 * 1000),
    });
  }

  for (const step of manual) {
    events.push({
      sku: step.sku,
      delta: step.delta,
      reason: step.delta > 0 ? 'manual_in' : 'manual_out',
      marketplace: null,
      reference: step.note,
      at: wibTime(addDays(today, -step.daysAgo), 7, 30),
    });
  }

  for (const product of finalStock) {
    const change = events
      .filter((e) => e.sku === product.sku)
      .reduce((total, e) => total + e.delta, 0);
    const soldToday = todayOrders
      .filter((o) => o.sku === product.sku)
      .reduce((total, o) => total + o.quantity, 0);
    events.push({
      sku: product.sku,
      delta: product.stock + soldToday - change,
      reason: 'adjustment',
      marketplace: null,
      reference: 'Stok awal',
      at: wibTime(addDays(today, -HISTORY_DAYS), 7, 0),
    });
  }

  // Urut waktu, supaya kolom "stok sesudah" di ledger berurutan.
  events.sort((a, b) => a.at.getTime() - b.at.getTime());
  return { events, today: todayOrders };
}
