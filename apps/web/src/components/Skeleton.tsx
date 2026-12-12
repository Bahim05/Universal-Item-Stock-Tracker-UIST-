import { cx } from '../lib/cx';

// Kotak abu-abu pengganti isi yang masih dimuat. Bentuknya meniru isi
// aslinya supaya halaman tidak melompat saat data datang. Denyutnya mati
// saat reduce motion aktif.
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx('block rounded-sm bg-line/70 motion-safe:animate-pulse', className)}
    />
  );
}
