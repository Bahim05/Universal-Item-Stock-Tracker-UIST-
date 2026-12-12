import {
  MARKETPLACE_LABELS,
  STOCK_MOVEMENT_LABELS,
  type StockMovementReason,
  type StockMovementRow,
} from '@uist/shared';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  type LucideIcon,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import { Link } from 'react-router';
import { cx } from '../../lib/cx';
import { formatDelta, formatNumber, formatWhen } from '../../lib/format';
import { movementSource } from './movement-source';

// Potongan tampilan satu baris riwayat stok. Dipakai halaman Riwayat Stok
// dan daftar aktivitas terbaru di Dasbor, supaya keduanya terlihat sama.

const reasonIcon: Record<StockMovementReason, LucideIcon> = {
  manual_in: ArrowDownToLine,
  manual_out: ArrowUpFromLine,
  marketplace_order: ShoppingBag,
  order_cancelled: RotateCcw,
  adjustment: SlidersHorizontal,
};

export const sourceOf = (m: StockMovementRow) =>
  movementSource(m.reason, m.marketplace ? MARKETPLACE_LABELS[m.marketplace] : null);

export function ReasonLabel({ movement }: { movement: StockMovementRow }) {
  const Icon = reasonIcon[movement.reason];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Icon size={16} aria-hidden className="shrink-0 text-ink-500" />
      <span>
        {STOCK_MOVEMENT_LABELS[movement.reason]}
        <span className="text-ink-500"> · {sourceOf(movement)}</span>
      </span>
    </span>
  );
}

// Penambahan stok hijau, pengurangan tetap gelap: pengurangan bukan
// kesalahan, hanya arah perubahan (pola PhoneTransactionHistory.jpg).
export function Delta({ value }: { value: number }) {
  return (
    <span
      className={cx(
        'font-num text-body font-semibold tabular-nums',
        value > 0 ? 'text-success' : 'text-ink-900',
      )}
    >
      {formatDelta(value)}
    </span>
  );
}

// Versi HP: satu kartu per perubahan, pola PhoneTransactionHistory.jpg.
export function MovementCard({ movement }: { movement: StockMovementRow }) {
  const Icon = reasonIcon[movement.reason];
  return (
    <Link to={`/produk/${movement.productId}`} className="flex items-center gap-3">
      <span
        className={cx(
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          movement.delta > 0 ? 'bg-success-soft text-success' : 'bg-ivory-50 text-ink-600',
        )}
      >
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium">{movement.productName}</span>
        <span className="block truncate text-caption text-ink-500">
          {STOCK_MOVEMENT_LABELS[movement.reason]} · {sourceOf(movement)} ·{' '}
          {formatWhen(movement.createdAt)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <Delta value={movement.delta} />
        <span className="font-num text-caption text-ink-500 tabular-nums">
          sisa {formatNumber(movement.balanceAfter)}
        </span>
      </span>
    </Link>
  );
}
