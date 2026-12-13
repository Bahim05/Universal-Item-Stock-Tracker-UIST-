import { Smartphone, Sparkle, Target, Wallet } from 'lucide-react';
import { cx } from '../../lib/cx';
import { formatPrice } from '../../lib/plans';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const REASONS = [
  {
    icon: Target,
    title: 'Fokus satu pekerjaan',
    text: 'Menyamakan stok antarmarketplace, tanpa fitur yang tidak kamu pakai.',
  },
  {
    icon: Sparkle,
    title: 'Sederhana',
    text: 'Dibuat untuk penjual kecil yang mengurus tokonya sendiri.',
  },
  {
    icon: Wallet,
    title: 'Harga terjangkau',
    text: `Mulai ${formatPrice(0)}. Paket berbayar mulai ${formatPrice(49_000)} per bulan.`,
  },
  {
    icon: Smartphone,
    title: 'Nyaman di HP',
    text: 'Buka lewat browser, tampilannya menyesuaikan layar ponsel.',
  },
];

export function WhySection() {
  return (
    <section aria-labelledby="kenapa-judul" className={cx(SECTION, 'bg-ledger text-white')}>
      <Reveal className={cx(CONTAINER, 'grid items-center gap-14 lg:grid-cols-2 lg:gap-20')}>
        <img
          src="/landing/terima-pesanan.webp"
          alt="Penjual pakaian menerima telepon sambil memeriksa pesanan di laptop"
          width={1100}
          height={619}
          loading="lazy"
          className="aspect-4/3 w-full rounded-xl rounded-tr-[60px] object-cover"
        />
        <div className="flex flex-col gap-10">
          <SectionHeading id="kenapa-judul" title="Kenapa pakai" accent="UIST?" tone="dark" />
          <ul className="grid gap-8 sm:grid-cols-2">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-2">
                <Icon size={32} strokeWidth={1.6} aria-hidden className="text-green-300" />
                <h3 className="mt-1 text-title font-semibold">{title}</h3>
                <p className="text-small text-pretty text-ink-on-dark">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
