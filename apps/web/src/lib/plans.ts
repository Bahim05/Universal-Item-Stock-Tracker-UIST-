import type { Plan, PlanCode } from '@uist/shared';
import { formatNumber } from './format';

// Teks kartu paket, dipakai halaman Paket di app dan kartu harga di landing.

// Paket yang ditonjolkan dengan kartu gelap: paket berbayar termurah,
// langkah pertama yang wajar setelah kuota Gratis habis.
export const FEATURED_PLAN: PlanCode = 'starter';

export const formatPrice = (price: number) => (price === 0 ? 'Rp0' : `Rp${formatNumber(price)}`);

// Notifikasi, impor, dan laporan belum dibuat di prototype (docs/02, FR-14
// sampai FR-16), jadi diberi tanda "menyusul" supaya kartu tidak menjanjikan
// fitur yang belum ada.
export function planFeatures(plan: Omit<Plan, 'id'>): { text: string; later?: boolean }[] {
  const features: { text: string; later?: boolean }[] = [
    {
      text:
        plan.maxLinkedProducts === null
          ? 'Produk tertaut tak terbatas'
          : `${formatNumber(plan.maxLinkedProducts)} produk tertaut`,
    },
    {
      text:
        plan.maxConnections === null
          ? 'Semua marketplace'
          : `${formatNumber(plan.maxConnections)} toko marketplace`,
    },
    {
      text:
        plan.historyDays === null
          ? 'Riwayat stok penuh'
          : `Riwayat stok ${formatNumber(plan.historyDays)} hari`,
    },
    { text: 'Sinkronisasi stok otomatis' },
  ];
  if (plan.hasEmailNotification) features.push({ text: 'Notifikasi email', later: true });
  if (plan.hasWhatsappNotification) features.push({ text: 'Notifikasi WhatsApp', later: true });
  if (plan.canImportAll) features.push({ text: 'Impor seluruh toko', later: true });
  if (plan.hasSalesReport) features.push({ text: 'Laporan penjualan', later: true });
  return features;
}
