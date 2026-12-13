import type { CSSProperties } from 'react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

// Jenis toko yang cocok, memakai foto produk contoh dari katalog simulasi.
// glow: warna cahaya lembut di belakang foto.
const AUDIENCES = [
  {
    title: 'Toko fashion',
    lines: [
      'Banyak ukuran dan warna',
      'Tiap varian punya stok sendiri, jadi yang habis tidak ikut terjual',
    ],
    images: ['kaos-putih', 'kaos-hitam'],
    glow: 'bg-[radial-gradient(closest-side,var(--color-paper),rgb(255_255_255/0.5)_45%,transparent)]',
  },
  {
    title: 'Kopi dan minuman',
    lines: [
      'Produk yang sama dipasang di dua toko',
      'Restok cukup dicatat sekali, datanya otomatis berubah',
    ],
    images: ['kopi-arabika', 'kopi-susu', 'kopi-robusta'],
    glow: 'bg-[radial-gradient(closest-side,var(--color-sun-200),rgb(255_233_172/0.5)_50%,transparent)]',
  },
  {
    title: 'Kemasan dan kerajinan',
    lines: [
      'Sering dipesan dalam jumlah banyak',
      'Selisih sedikit saja bisa membuat pesanan gagal',
    ],
    images: ['paper-cup', 'pouch-kraft', 'totebag'],
    glow: 'bg-[radial-gradient(closest-side,var(--color-lime-200),rgb(222_242_156/0.5)_50%,transparent)]',
  },
];

// Posisi foto saat diam dan saat diarahkan, tergantung jumlahnya.
const FAN: Record<number, string[]> = {
  2: [
    '-translate-x-7 -rotate-6 group-hover:-translate-x-16 group-hover:-rotate-12',
    'translate-x-7 rotate-6 group-hover:translate-x-16 group-hover:rotate-12',
  ],
  3: [
    '-translate-x-14 -rotate-12 group-hover:-translate-x-24 group-hover:-rotate-[18deg]',
    'group-hover:-translate-y-3 group-hover:scale-110',
    'translate-x-14 rotate-12 group-hover:translate-x-24 group-hover:rotate-[18deg]',
  ],
};

export function AudienceSection() {
  return (
    <section aria-labelledby="siapa-judul" className={cx(SECTION, 'bg-mint-dots')}>
      <SectionDivider shape="curve" className="text-green-900" />
      <Reveal effect="none" className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <div className="reveal-item">
          <SectionHeading
            id="siapa-judul"
            align="center"
            title="Cocok untuk kamu yang punya"
            accent="toko ini!!!"
            description="Siapa pun yang menjual produk yang sama di lebih dari satu marketplace"
          />
        </div>
        <ul className="mx-auto grid w-full max-w-[420px] gap-12 lg:max-w-none lg:grid-cols-3 lg:gap-8">
          {AUDIENCES.map((audience, index) => (
            <li
              key={audience.title}
              className="reveal-item"
              style={{ '--i': index + 1 } as CSSProperties}
            >
              <article className="group flex flex-col items-center gap-3 text-center">
                <div aria-hidden className="relative h-64 w-full">
                  <span
                    className={cx(
                      'absolute top-1/2 left-1/2 size-72 -translate-1/2 rounded-full motion-ok:transition-[scale] motion-ok:duration-500 motion-ok:group-hover:scale-110',
                      audience.glow,
                    )}
                  />
                  {audience.images.map((image, order) => (
                    // Pembungkusnya yang menengahkan, supaya translate pada foto
                    // bebas dipakai untuk menyebarkannya.
                    <span key={image} className="absolute top-1/2 left-1/2 -translate-1/2">
                      <img
                        src={`/products/${image}.png`}
                        alt=""
                        loading="lazy"
                        className={cx(
                          'block size-48 max-w-none object-contain drop-shadow-xl motion-ok:transition-[translate,rotate,scale] motion-ok:duration-500 motion-ok:ease-enter',
                          FAN[audience.images.length]?.[order],
                        )}
                      />
                    </span>
                  ))}
                </div>
                <h3 className="text-card-title font-semibold">{audience.title}</h3>
                <p className="max-w-[34ch] text-small text-pretty text-ink-600">
                  {audience.lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </p>
              </article>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
