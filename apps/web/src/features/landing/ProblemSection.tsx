import { PLANS } from '@uist/shared';
import { RefreshCw } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cx';
import { CountUp } from './CountUp';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const free = PLANS[0];

// Dua warna yang menyilang: kiri atas dan kanan bawah limau, dua lainnya
// kuning (permintaan pemilik proyek).
const LIME = 'bg-linear-to-br from-lime-100 via-lime-200 to-lime-300';
const SUN = 'bg-linear-to-br from-sun-200 via-sun-300 to-sun-400';

// Hanya fakta produk, bukan statistik karangan (docs/07). Marketplace yang
// disimulasikan di prototype ada dua: Shopee dan Tokopedia.
const FACTS = [
  { value: 2, label: 'marketplace: Shopee dan Tokopedia', tone: LIME },
  { value: PLANS.length, label: 'pilihan paket', tone: SUN },
  {
    value: free?.maxLinkedProducts ?? 10,
    label: 'produk tertaut di paket Gratis',
    tone: SUN,
  },
  { value: 0, prefix: 'Rp', label: 'untuk mulai', tone: LIME },
];

export function ProblemSection() {
  return (
    <section aria-labelledby="masalah-judul" className={cx(SECTION, 'bg-cream-ledger')}>
      <Reveal
        effect="none"
        className={cx(CONTAINER, 'grid items-center gap-14 lg:grid-cols-2 lg:gap-20')}
      >
        <Collage />
        <div className="reveal-item flex flex-col gap-8">
          <SectionHeading
            id="masalah-judul"
            tone="cream"
            title="Stok manual bikin pesanan"
            accent="dibatalkan"
            description={[
              'Jangan sampai lupa ganti stok karena harus dikerjakan manual',
              'Produk yang sudah habis masih bisa dipesan di marketplace lain, akhirnya pesanannya harus dibatalkan, dan toko bisa kena penalti',
            ]}
          />
          <dl className="grid grid-cols-2 gap-3 sm:gap-4">
            {FACTS.map((fact) => (
              <div
                key={fact.label}
                className={cx(
                  'flex flex-col-reverse justify-end gap-1 rounded p-4 text-ink-900 shadow-card duration-200 ease-standard hover:shadow-overlay motion-ok:transition-[translate,box-shadow] motion-ok:hover:-translate-y-1 sm:p-5',
                  fact.tone,
                )}
              >
                <dt className="text-small">{fact.label}</dt>
                <dd className="font-num text-display font-semibold tabular-nums">
                  <CountUp value={fact.value} prefix={fact.prefix} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>
    </section>
  );
}

// Kolase tiga foto (pola video referensi, sudutnya dibuat tajam sesuai
// permintaan) dan penanda sinkron yang berputar di pertemuannya.
function Collage() {
  const frame = 'reveal-item group overflow-hidden rounded shadow-card';
  const photo =
    'size-full object-cover motion-ok:transition-[scale] motion-ok:duration-700 motion-ok:ease-enter motion-ok:group-hover:scale-110';
  const order = (index: number) => ({ '--i': index }) as CSSProperties;

  return (
    <div className="relative">
      <div className="grid h-[380px] grid-cols-5 grid-rows-2 gap-4 sm:h-[520px]">
        <div style={order(0)} className={cx(frame, 'col-span-3')}>
          <img
            src="/landing/cek-pesanan.webp"
            alt="Penjual mencocokkan paket dengan pesanan di ponselnya"
            width={1000}
            height={667}
            loading="lazy"
            className={photo}
          />
        </div>
        <div style={order(1)} className={cx(frame, 'col-span-2 row-span-2')}>
          <img
            src="/landing/meja-kemas.webp"
            alt="Pemilik toko menyiapkan pesanan di meja kerjanya"
            width={800}
            height={1200}
            loading="lazy"
            className={photo}
          />
        </div>
        <div style={order(2)} className={cx(frame, 'col-span-3')}>
          <img
            src="/landing/lipat-kardus.webp"
            alt="Penjual melipat kardus untuk mengemas barang"
            width={900}
            height={720}
            loading="lazy"
            className={photo}
          />
        </div>
      </div>
      <span
        aria-hidden
        className="absolute top-1/2 left-[60%] flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:size-24"
      >
        <span className="absolute inset-0 rounded-full bg-lime-300 motion-ok:animate-ping-soft" />
        <span className="relative flex size-full items-center justify-center rounded-full border-[6px] border-cream-100 bg-linear-to-br from-lime-200 to-lime-400 text-green-950 shadow-card">
          <RefreshCw
            size={32}
            className="motion-ok:animate-spin motion-ok:[animation-duration:6s]"
          />
        </span>
      </span>
    </div>
  );
}
