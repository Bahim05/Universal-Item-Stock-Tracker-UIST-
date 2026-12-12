import type { SyncStatus } from '@uist/shared';
import { CircleCheck, CircleX, LoaderCircle, type LucideIcon } from 'lucide-react';
import { cx } from '../lib/cx';

type StatusStyle = { label: string; icon: LucideIcon; color: string; spin?: boolean };

// Setiap status punya bentuk ikon sendiri (pola GitHub Actions), jadi
// tetap bisa dibedakan tanpa melihat warna.
const syncStyles: Record<SyncStatus, StatusStyle> = {
  synced: { label: 'Tersinkron', icon: CircleCheck, color: 'text-success' },
  pending: { label: 'Menunggu', icon: LoaderCircle, color: 'text-pending', spin: true },
  failed: { label: 'Gagal sinkron', icon: CircleX, color: 'text-danger' },
};

type SyncStatusLabelProps = {
  status: SyncStatus;
  // Nama toko ditampilkan di samping ikon, misalnya "Shopee".
  shop?: string;
  className?: string;
};

// Status sinkron sebagai ikon dan teks berwarna, tanpa latar, supaya baris
// tabel tetap tenang (revisi pemilik proyek setelah Fase 6).
export function SyncStatusLabel({ status, shop, className }: SyncStatusLabelProps) {
  const { label, icon: Icon, color, spin } = syncStyles[status];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 text-small font-medium whitespace-nowrap',
        color,
        className,
      )}
    >
      <Icon
        size={16}
        aria-hidden
        className={cx('shrink-0', spin && 'motion-safe:animate-[spin_2s_linear_infinite]')}
      />
      {shop ? (
        <>
          <span>{shop}</span>
          {/* Di layar, status cukup terbaca dari ikon dan warna. Pembaca
              layar tetap mendapat teks lengkapnya. */}
          <span className="sr-only">: {label}</span>
        </>
      ) : (
        label
      )}
    </span>
  );
}
