import { PLANS } from '@uist/shared';
import { RefreshCw } from 'lucide-react';
import { cx } from '../../lib/cx';
import { formatPrice } from '../../lib/plans';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

// Hanya fakta produk, bukan statistik karangan (docs/07). Marketplace yang
// disimulasikan di prototype ada dua: Shopee dan Tokopedia.
const FACTS = [
  { value: '2', label: 'marketplace: Shopee dan Tokopedia' },
  { value: String(PLANS.length), label: 'pilihan paket' },
  { value: formatPrice(0), label: 'untuk mulai' },
];

export function ProblemSection() {
  return (
    <section aria-labelledby="masalah-judul" className={cx(SECTION, 'bg-paper')}>
      <Reveal className={cx(CONTAINER, 'grid items-center gap-14 lg:grid-cols-2 lg:gap-20')}>
        <Collage />
        <div className="flex flex-col gap-8">
          <SectionHeading
            id="masalah-judul"
            title="Stok manual bikin pesanan"
            accent="dibatalkan."
            description="Kalau stok di tiap marketplace diubah satu per satu, angkanya cepat tidak sama. Barang yang sudah habis masih bisa dipesan, pesanannya harus dibatalkan, dan toko bisa kena penalti."
          />
          <dl className="grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
            {FACTS.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-small text-ink-500">{fact.label}</dt>
                <dd className="font-num text-display font-semibold text-green-700 tabular-nums">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>
    </section>
  );
}

// Kolase tiga foto dengan sudut luar sangat bulat, seperti di video referensi,
// dan penanda sinkron yang berputar di pertemuannya.
function Collage() {
  const photo = 'size-full rounded-md object-cover';
  return (
    <div className="relative">
      <div className="grid h-[380px] grid-cols-5 grid-rows-2 gap-4 sm:h-[500px]">
        <img
          src="/landing/cek-pesanan.webp"
          alt="Penjual mencocokkan paket dengan pesanan di ponselnya"
          width={1000}
          height={667}
          loading="lazy"
          className={cx(photo, 'col-span-3 rounded-tl-[60px]')}
        />
        <img
          src="/landing/meja-kemas.webp"
          alt="Pemilik toko menyiapkan pesanan di meja kerjanya"
          width={800}
          height={1200}
          loading="lazy"
          className={cx(photo, 'col-span-2 row-span-2 rounded-br-[60px]')}
        />
        <img
          src="/landing/lipat-kardus.webp"
          alt="Penjual melipat kardus untuk mengemas barang"
          width={900}
          height={720}
          loading="lazy"
          className={cx(photo, 'col-span-3 rounded-bl-[60px]')}
        />
      </div>
      <span
        aria-hidden
        className="absolute top-1/2 left-[60%] flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[6px] border-paper bg-green-700 text-white sm:size-24"
      >
        <RefreshCw size={32} className="motion-ok:animate-spin motion-ok:[animation-duration:6s]" />
      </span>
    </div>
  );
}
