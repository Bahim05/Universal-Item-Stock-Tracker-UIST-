import NumberFlow, { NumberFlowElement } from '@number-flow/react';
import { cx } from '../lib/cx';
import { formatNumber } from '../lib/format';

// Lama putaran digit. Bawaan NumberFlow 900 ms, dipendekkan karena penjual
// ingin cepat. Kurva pegas bawaannya tetap dipakai.
const SPIN_MS = 600;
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
};

// Angka stok: font Outfit dengan digit selebar sama, dan digit berputar
// saat nilainya berubah. NumberFlow sendiri langsung mengganti angka tanpa
// animasi kalau reduce motion aktif. NumberFlow menggambar digit di dalam
// shadow DOM, jadi angka teks biasa ditambahkan untuk pembaca layar,
// pencarian halaman, dan salin teks.
export function StockNumber({ value, level = 'normal', className }: StockNumberProps) {
  return (
    <span className={cx('font-num font-semibold tabular-nums', levelClasses[level], className)}>
      <span aria-hidden>
        <NumberFlow
          value={value}
          locales="id-ID"
          transformTiming={{ ...transformTiming, duration: SPIN_MS }}
          opacityTiming={{ ...opacityTiming, duration: SPIN_MS / 2 }}
        />
      </span>
      <span className="sr-only">{formatNumber(value)}</span>
    </span>
  );
}
