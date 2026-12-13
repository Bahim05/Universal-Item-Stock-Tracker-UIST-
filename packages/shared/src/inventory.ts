import { z } from 'zod';
import type { Marketplace } from './schemas';

// Sama dengan enum stock_movement_reason di database.
export const STOCK_MOVEMENT_REASONS = [
  'manual_in',
  'manual_out',
  'marketplace_order',
  'order_cancelled',
  'adjustment',
] as const;

export type StockMovementReason = (typeof STOCK_MOVEMENT_REASONS)[number];

// Nama jenis perubahan untuk teks antarmuka.
export const STOCK_MOVEMENT_LABELS: Record<StockMovementReason, string> = {
  manual_in: 'Stok masuk',
  manual_out: 'Stok keluar',
  marketplace_order: 'Pesanan',
  order_cancelled: 'Pesanan batal',
  adjustment: 'Penyesuaian',
};

// Satu baris ledger, seperti dikirim GET /api/products/:id/movements.
export type StockMovement = {
  id: string;
  productId: string;
  delta: number;
  reason: StockMovementReason;
  connectionId: string | null;
  // Catatan stok manual, atau nomor pesanan untuk perubahan dari marketplace.
  reference: string | null;
  balanceAfter: number;
  createdBy: string | null;
  createdAt: string;
};

// Satu baris GET /api/movements (Riwayat Stok semua produk). Sumber
// perubahan terbaca dari marketplace: null berarti perubahan manual.
export type StockMovementRow = StockMovement & {
  productName: string;
  productSku: string;
  productImagePath: string | null;
  marketplace: Marketplace | null;
};

// Filter Riwayat Stok. Tanggal berformat YYYY-MM-DD dan dihitung penuh satu
// hari (from mulai pukul 00.00, to sampai akhir hari).
export const movementListQuerySchema = z.object({
  productId: z.uuid('ID produk tidak valid').optional(),
  reason: z.enum(STOCK_MOVEMENT_REASONS, { error: 'Jenis perubahan tidak dikenal' }).optional(),
  from: z.iso.date('Tanggal mulai tidak valid').optional(),
  to: z.iso.date('Tanggal akhir tidak valid').optional(),
});

export type MovementListQuery = z.infer<typeof movementListQuerySchema>;
