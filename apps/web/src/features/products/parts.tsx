import { type ListingSummary, MARKETPLACE_LABELS, type Marketplace } from '@uist/shared';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { cx } from '../../lib/cx';
import { imageSrc } from '../../lib/image';

// Potongan tampilan produk yang dipakai di beberapa halaman.

const tiles = [
  'bg-tile-1 text-tile-1-ink',
  'bg-tile-2 text-tile-2-ink',
  'bg-tile-3 text-tile-3-ink',
  'bg-tile-4 text-tile-4-ink',
];

// Warna kotak mengikuti nama kategori, jadi produk sekategori tampak
// sewarna dan warnanya tetap sama di setiap halaman.
function tileFor(category: string | undefined) {
  if (!category) return 'bg-mist-50 text-ink-500';
  const sum = [...category].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  return tiles[sum % tiles.length];
}

// Kotak foto bersudut tajam, mengikuti daftar produk acuan pemilik proyek.
const thumbBase =
  'flex shrink-0 items-center justify-center overflow-hidden transition-transform duration-200 ease-enter motion-ok:group-hover:scale-105';

// Foto produk. Produk tanpa foto (buatan penjual, karena unggah foto belum
// ada) memakai kotak berisi inisial dari dua kata pertama namanya. Kotaknya
// membesar sedikit saat baris atau tautan induknya diarahkan.
export function ProductThumb({
  name,
  category,
  image,
  size = 'md',
}: {
  name: string;
  category?: string;
  image: string | null;
  // sm untuk baris ringkas (riwayat dan Dasbor), md untuk daftar produk,
  // lg untuk judul Detail Produk.
  size?: 'sm' | 'md' | 'lg';
}) {
  // Di laptop kecil foto daftar produk mengecil supaya tabel muat.
  const box = { sm: 'size-12', md: 'size-12 xl:size-16', lg: 'size-24' }[size];
  if (image) {
    return (
      <span aria-hidden className={cx(thumbBase, box, 'bg-shell-mid')}>
        {/* alt kosong: nama produk sudah tertulis di sebelahnya. */}
        <img
          src={imageSrc(image)}
          alt=""
          loading="lazy"
          className="size-full object-contain p-1.5"
        />
      </span>
    );
  }
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cx(
        thumbBase,
        box,
        'font-semibold',
        size === 'lg' ? 'text-title' : 'text-small',
        tileFor(category),
      )}
    >
      {initials}
    </span>
  );
}

// Status sinkron produk di satu marketplace, untuk kolom per toko.
export function ShopCell({
  listings,
  marketplace,
}: {
  listings: ListingSummary[];
  marketplace: Marketplace;
}) {
  const listing = listings.find((l) => l.marketplace === marketplace);
  if (!listing) {
    return (
      <span className="text-ink-500">
        <span aria-hidden>–</span>
        <span className="sr-only">Belum tertaut</span>
      </span>
    );
  }
  return <SyncStatusLabel status={listing.syncStatus} />;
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
      <StockNumber value={stock} level={level} className={className} deltaSide="left" />
      {level !== 'normal' && (
        <span className={cx('text-caption', level === 'out' ? 'text-danger' : 'text-warning')}>
          {stock < 0 ? 'Minus (oversell)' : levelNote[level]}
        </span>
      )}
    </div>
  );
}
