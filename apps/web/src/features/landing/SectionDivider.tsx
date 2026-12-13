import { cx } from '../../lib/cx';

// Bentuk tepi yang menggantung dari atas, digambar di kotak 1440 x 80.
const SHAPES = {
  wave: 'M0 0H1440V34C1200 84 960 76 720 46C480 16 240 14 0 52Z',
  slant: 'M0 0H1440V6L0 80Z',
  curve: 'M0 0H1440V8C1000 100 440 100 0 8Z',
} as const;

type SectionDividerProps = {
  shape: keyof typeof SHAPES;
  // Warna seksi tetangga sebagai kelas text-*.
  className: string;
  position?: 'top' | 'bottom';
};

/*
 * Pemisah antarseksi: tepi seksi tetangga menjorok ke seksi ini dengan bentuk
 * gelombang, miring, atau lengkung, bukan garis lurus. preserveAspectRatio
 * "none" membuat bentuknya meregang mengikuti lebar layar.
 */
export function SectionDivider({ shape, className, position = 'top' }: SectionDividerProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      focusable="false"
      className={cx(
        'pointer-events-none absolute inset-x-0 h-10 w-full lg:h-20',
        position === 'top' ? '-top-px' : '-bottom-px -scale-y-100',
        className,
      )}
    >
      <path d={SHAPES[shape]} fill="currentColor" />
    </svg>
  );
}
