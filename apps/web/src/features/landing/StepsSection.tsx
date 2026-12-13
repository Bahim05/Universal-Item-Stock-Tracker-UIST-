import { Link2, RefreshCw, Store, UserPlus } from 'lucide-react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const STEPS = [
  { icon: UserPlus, title: 'Daftar', text: 'Buat akun dengan email dan nama usahamu.' },
  {
    icon: Store,
    title: 'Hubungkan toko',
    text: 'Izinkan UIST mengakses toko Shopee dan Tokopedia.',
  },
  { icon: Link2, title: 'Tautkan produk', text: 'Pasangkan produkmu dengan listing di tiap toko.' },
  {
    icon: RefreshCw,
    title: 'Stok tersinkron',
    text: 'Pesanan masuk, stok di toko lain ikut berubah.',
  },
];

export function StepsSection() {
  return (
    <section id="cara-kerja" aria-labelledby="cara-judul" className={cx(SECTION, 'bg-paper')}>
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-14')}>
        <SectionHeading
          id="cara-judul"
          title="Mulai dalam empat"
          accent="langkah."
          align="center"
        />
        <div className="relative">
          {/* Garis penghubung antarlangkah, memanjang saat seksi muncul. */}
          <span
            aria-hidden
            className="absolute top-8 left-[12.5%] hidden h-0.5 w-3/4 origin-left bg-green-700/35 lg:block motion-ok:scale-x-0 motion-ok:transition-[scale] motion-ok:delay-200 motion-ok:duration-1000 motion-ok:ease-enter motion-ok:group-data-[shown=true]/reveal:scale-x-100"
          />
          <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="group flex flex-col items-center gap-3 text-center">
                <span className="relative flex size-16 items-center justify-center rounded-full bg-green-700 text-white transition-colors duration-200 group-hover:bg-green-900">
                  <Icon size={28} aria-hidden />
                  <span
                    aria-hidden
                    className="absolute -top-1 -right-3 flex size-8 items-center justify-center rounded-full border-2 border-paper bg-green-100 font-num text-small font-semibold text-green-900"
                  >
                    {index + 1}
                  </span>
                </span>
                <h3 className="mt-2 text-card-title font-semibold">{title}</h3>
                <p className="max-w-[28ch] text-small text-pretty text-ink-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
    </section>
  );
}
