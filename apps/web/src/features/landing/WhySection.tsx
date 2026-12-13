import { Smartphone, Sparkle, Target, Wallet } from 'lucide-react';
import { cx } from '../../lib/cx';
import { formatPrice } from '../../lib/plans';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

const REASONS = [
  {
    icon: Target,
    title: 'Fokus satu pekerjaan',
    text: 'Menyamakan stok di semua marketplace, supaya kamu bisa fokus jualan',
  },
  {
    icon: Sparkle,
    title: 'Sederhana',
    text: 'Dibuat untuk UMKM yang mengurus tokonya sendiri',
  },
  {
    icon: Wallet,
    title: 'Harga terjangkau',
    text: `Mulai ${formatPrice(0)}, paket berbayar mulai ${formatPrice(49_000)} per bulan`,
  },
  {
    icon: Smartphone,
    title: 'Selalu di genggaman',
    text: 'Cek stok kapan saja dan di mana saja',
  },
];

// Sekat garis di dalam panel, tidak menyentuh tepinya (pola "satu kartu,
// dipisah garis" di docs/07). Di HP satu kolom, di layar lebih lebar 2 x 2.
const DIVIDERS = [
  'after:block sm:before:block',
  'after:block',
  'after:block sm:after:hidden sm:before:block',
  '',
];

export function WhySection() {
  return (
    <section aria-labelledby="kenapa-judul" className={cx(SECTION, 'bg-aqua text-green-950')}>
      <SectionDivider shape="wave" className="text-mint-100" />
      <Reveal
        effect="none"
        className={cx(CONTAINER, 'grid items-center gap-14 lg:grid-cols-2 lg:gap-20')}
      >
        <div className="reveal-item">
          <div className="relative">
            <span
              aria-hidden
              className="absolute -inset-3 -rotate-3 rounded bg-linear-to-br from-sun-300 to-lime-300 shadow-card"
            />
            <img
              src="/landing/terima-pesanan.webp"
              alt="Penjual pakaian menerima telepon sambil memeriksa pesanan di laptop"
              width={1100}
              height={619}
              loading="lazy"
              className="relative aspect-4/3 w-full rounded object-cover"
            />
          </div>
        </div>
        <div className="flex flex-col gap-10">
          <div className="reveal-item">
            <SectionHeading id="kenapa-judul" title="Kenapa pakai" accent="UIST?" tone="aqua" />
          </div>
          <ul className="reveal-item grid rounded bg-linear-to-br from-paper via-paper/85 to-aqua-200/80 text-ink-900 shadow-overlay sm:grid-cols-2">
            {REASONS.map(({ icon: Icon, title, text }, index) => (
              <li
                key={title}
                className={cx(
                  'group relative flex flex-col gap-2 p-6 sm:p-7',
                  'before:absolute before:inset-y-6 before:right-0 before:hidden before:w-px before:bg-green-950/15',
                  'after:absolute after:inset-x-6 after:bottom-0 after:hidden after:h-px after:bg-green-950/15',
                  DIVIDERS[index],
                )}
              >
                <Icon
                  size={30}
                  strokeWidth={1.6}
                  aria-hidden
                  className="text-green-700 motion-ok:transition-[rotate,scale] motion-ok:duration-300 motion-ok:group-hover:-rotate-6 motion-ok:group-hover:scale-115"
                />
                <h3 className="mt-1 text-title font-semibold">{title}</h3>
                <p className="text-small text-pretty text-ink-600">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
      <SectionDivider shape="slant" position="bottom" className="text-cream-100" />
    </section>
  );
}
