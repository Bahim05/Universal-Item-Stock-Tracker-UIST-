import NumberFlow, { NumberFlowElement } from '@number-flow/react';
import { cx } from '../lib/cx';
import { formatDelta, formatNumber } from '../lib/format';
import { useValueChange } from '../lib/use-value-change';

// Lama putaran digit, sama dengan bawaan NumberFlow supaya perubahannya
// sempat terlihat. Kurva pegas bawaannya tetap dipakai.
const SPIN_MS = 900;
const { transformTiming, opacityTiming } = NumberFlowElement.defaultProps;

export type StockLevel = 'normal' | 'low' | 'out';

// Stok habis atau minus (oversell) lebih penting dari stok menipis, jadi
// dicek lebih dulu.
export function stockLevel(stock: number, lowStockThreshold: number): StockLevel {
  if (stock <= 0) return 'out';
  if (stock <= lowStockThreshold) return 'low';
  return 'normal';
}

// Stok normal tidak diberi warna sendiri, jadi mengikuti warna teks
// induknya (misalnya putih di kartu hijau tua).
const levelClasses: Record<StockLevel, string> = {
  normal: '',
  low: 'text-warning',
  out: 'text-danger',
};

type StockNumberProps = {
  value: number;
  level?: StockLevel;
  className?: string;
  // Sisi tempat tanda perubahan ("-2") muncul. Angka rata kanan memakai
  // "left" supaya tandanya tidak keluar dari kartu.
  deltaSide?: 'left' | 'right';
  // Untuk angka yang naiknya berarti buruk, misalnya "Perlu restok".
  upIsBad?: boolean;
};

// Angka stok: font Outfit dengan digit selebar sama, dan digit berputar
// saat nilainya berubah. Saat berubah, warnanya berkedip dan selisihnya
// melayang sebentar, supaya pesanan yang masuk langsung terasa. NumberFlow
// sendiri langsung mengganti angka tanpa animasi kalau reduce motion aktif.
// NumberFlow menggambar digit di dalam shadow DOM, jadi angka teks biasa
// ditambahkan untuk pembaca layar, pencarian halaman, dan salin teks.
export function StockNumber({
  value,
  level = 'normal',
  className,
  deltaSide = 'right',
  upIsBad = false,
}: StockNumberProps) {
  const change = useValueChange(value);
  const good = change && change.delta > 0 !== upIsBad;

  return (
    <span
      className={cx(
        'relative inline-block font-num font-semibold tabular-nums',
        levelClasses[level],
        change && (good ? 'animate-value-up' : 'animate-value-down'),
        className,
      )}
    >
      <span aria-hidden>
        <NumberFlow
          value={value}
          locales="id-ID"
          transformTiming={{ ...transformTiming, duration: SPIN_MS }}
          opacityTiming={{ ...opacityTiming, duration: SPIN_MS / 2 }}
        />
      </span>
      <span className="sr-only">{formatNumber(value)}</span>
      {change && (
        <span
          aria-hidden
          className={cx(
            'pointer-events-none absolute top-1/2 z-10 -translate-y-1/2',
            deltaSide === 'left' ? 'right-full mr-2' : 'left-full ml-2',
          )}
        >
          {/* key: setiap perubahan baru memulai animasinya dari awal. */}
          <span
            key={change.id}
            className={cx(
              'block animate-delta rounded-full px-2 py-0.5 text-caption font-semibold whitespace-nowrap',
              good ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
            )}
          >
            {formatDelta(change.delta)}
          </span>
        </span>
      )}
    </span>
  );
}
