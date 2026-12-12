import type { StockMovementReason } from '@uist/shared';

// Sumber perubahan stok untuk teks antarmuka. Pesanan dari toko yang sudah
// diputuskan kehilangan connection_id (ON DELETE SET NULL), jadi tidak
// boleh terbaca sebagai perubahan manual.
export function movementSource(reason: StockMovementReason, marketplace: string | null): string {
  if (marketplace) return marketplace;
  return reason === 'marketplace_order' || reason === 'order_cancelled'
    ? 'Toko terputus'
    : 'Manual';
}
