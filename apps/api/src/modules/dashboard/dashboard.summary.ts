import type { DailySales, Marketplace, StockForecast, TopProduct } from '@uist/shared';
import { addDays, wibDate } from '../../lib/wib';

// Perhitungan ringkasan penjualan dari baris ledger. Fungsi murni (tanpa
// database), supaya aturannya bisa dites langsung.

export type SalesRow = {
  createdAt: Date;
  // Negatif untuk pesanan, positif untuk pembatalan.
  delta: number;
  reason: string;
  productId: string;
  connectionId: string | null;
  reference: string | null;
  marketplace: Marketplace | null;
};

export type ProductStock = {
  id: string;
  name: string;
  imagePath: string | null;
  stockOnHand: number;
};

const TOP_PRODUCTS = 3;
const FORECASTS = 4;

export function summarizeSales(
  rows: SalesRow[],
  products: ProductStock[],
  period: { today: string; days: number },
) {
  const dates = Array.from({ length: period.days }, (_, i) =>
    addDays(period.today, i - period.days + 1),
  );
  const byDay = new Map(dates.map((date) => [date, new Map<Marketplace, number>()]));
  const byProduct = new Map<string, number>();
  const ordersByDay = new Map<string, Set<string>>();
  const lastOrderByConnection = new Map<string, Date>();
  let unitsSold = 0;

  for (const row of rows) {
    const date = wibDate(row.createdAt);
    const day = byDay.get(date);
    if (!day) continue;
    // Pembatalan mengurangi unit terjual di hari pembatalannya.
    const units = -row.delta;
    unitsSold += units;
    byProduct.set(row.productId, (byProduct.get(row.productId) ?? 0) + units);
    if (row.marketplace) {
      day.set(row.marketplace, (day.get(row.marketplace) ?? 0) + units);
    }
    if (row.reason !== 'marketplace_order') continue;
    // Satu pesanan bisa berisi beberapa barang, jadi dihitung per nomor.
    const orders = ordersByDay.get(date) ?? new Set<string>();
    orders.add(`${row.connectionId ?? ''}|${row.reference ?? ''}`);
    ordersByDay.set(date, orders);
    if (row.connectionId) {
      const last = lastOrderByConnection.get(row.connectionId);
      if (!last || row.createdAt > last) lastOrderByConnection.set(row.connectionId, row.createdAt);
    }
  }

  const salesByDay: DailySales[] = dates.map((date) => ({
    date,
    units: Object.fromEntries(
      [...(byDay.get(date) ?? [])].map(([marketplace, units]) => [marketplace, Math.max(units, 0)]),
    ),
  }));

  const byId = new Map(products.map((p) => [p.id, p]));
  const topProducts: TopProduct[] = [...byProduct]
    .flatMap(([productId, units]) => {
      const product = byId.get(productId);
      if (!product || units <= 0) return [];
      return [{ productId, productName: product.name, imagePath: product.imagePath, units }];
    })
    .sort((a, b) => b.units - a.units || a.productName.localeCompare(b.productName))
    .slice(0, TOP_PRODUCTS);

  const forecasts: StockForecast[] = products
    .flatMap((p) => {
      const forecast = {
        productId: p.id,
        productName: p.name,
        imagePath: p.imagePath,
        stock: p.stockOnHand,
      };
      if (p.stockOnHand <= 0) return [{ ...forecast, daysLeft: 0 }];
      const perDay = (byProduct.get(p.id) ?? 0) / period.days;
      // Produk tanpa penjualan tidak bisa diperkirakan.
      if (perDay <= 0) return [];
      return [{ ...forecast, daysLeft: Math.max(1, Math.floor(p.stockOnHand / perDay)) }];
    })
    .sort((a, b) => a.daysLeft - b.daysLeft || a.productName.localeCompare(b.productName))
    .slice(0, FORECASTS);

  return {
    unitsSold: Math.max(unitsSold, 0),
    ordersToday: ordersByDay.get(period.today)?.size ?? 0,
    ordersYesterday: ordersByDay.get(addDays(period.today, -1))?.size ?? 0,
    salesByDay,
    topProducts,
    forecasts,
    lastOrderByConnection,
  };
}
