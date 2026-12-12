import { type ListingSummary, MARKETPLACE_LABELS } from '@uist/shared';
import { Package } from 'lucide-react';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { cx } from '../../lib/cx';

// Potongan tampilan produk yang dipakai di beberapa halaman.

// Gambar produk dari seed menyusul. Sementara itu kotak ikon netral.
export function ProductThumb({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span
      className={cx(
        'flex shrink-0 items-center justify-center rounded-sm bg-green-100 text-green-700',
        size === 'md' ? 'size-10' : 'size-14',
      )}
    >
      <Package size={size === 'md' ? 18 : 24} aria-hidden />
    </span>
  );
}

export function ShopStatuses({ listings }: { listings: ListingSummary[] }) {
  if (listings.length === 0) {
    return <span className="text-small text-ink-500">Belum tertaut</span>;
  }
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {listings.map((l) => (
        <SyncStatusLabel
          key={l.marketplace}
          status={l.syncStatus}
          shop={MARKETPLACE_LABELS[l.marketplace]}
        />
      ))}
    </div>
  );
}

const levelNote = { low: 'Menipis', out: 'Habis' } as const;

// Angka stok rata kanan dengan keterangan kalau menipis, habis, atau minus.
export function StockCell({
  stock,
  lowStockThreshold,
  className = 'text-title',
}: {
  stock: number;
  lowStockThreshold: number;
  className?: string;
}) {
  const level = stockLevel(stock, lowStockThreshold);
  return (
    <div className="flex shrink-0 flex-col items-end">
      <StockNumber value={stock} level={level} className={className} />
      {level !== 'normal' && (
        <span className={cx('text-caption', level === 'out' ? 'text-danger' : 'text-warning')}>
          {stock < 0 ? 'Minus (oversell)' : levelNote[level]}
        </span>
      )}
    </div>
  );
}
