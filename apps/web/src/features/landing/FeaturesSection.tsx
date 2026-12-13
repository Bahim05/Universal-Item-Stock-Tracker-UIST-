import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { HistoryDemo, StatusCard, StockInOutDemo, SyncLedgerDemo } from './FeatureDemos';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

/*
 * Susunan "bento": kartu beda ukuran seperti kotak bekal. Kartu besar untuk
 * inti UIST, kartu lain untuk fitur pendukung. Peragaannya digambar langsung
 * di kartu, tanpa kotak di dalam kotak.
 */
export function FeaturesSection() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className={cx(SECTION, 'bg-mint-dots')}>
      <SectionDivider shape="slant" className="text-green-900" />
      <div className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <Reveal>
          <SectionHeading
            id="fitur-judul"
            title="Semua stok"
            accent="tersinkronisasi"
            align="center"
          />
        </Reveal>

        <Reveal effect="none">
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Card
              index={0}
              title="Sinkron otomatis"
              text="Pesanan masuk di satu toko, stok di toko lain ikut berkurang dalam hitungan detik"
              className="md:col-span-2 lg:row-span-2"
              surface="bg-ledger text-white"
              textTone="text-ink-on-dark"
              big
            >
              <SyncLedgerDemo />
            </Card>
            <Card
              index={1}
              title="Stok masuk dan keluar"
              text="Catat restok atau penjualan, data barunya dikirim ke semua toko"
              surface="bg-linear-to-br from-sun-200 via-sun-200 to-lime-200"
            >
              <StockInOutDemo />
            </Card>
            <Card
              index={2}
              title="Riwayat stok"
              text="Setiap perubahan tercatat: kapan, berapa, dan dari mana asalnya"
              surface="bg-linear-to-br from-paper via-mint-100 to-aqua-200"
            >
              <HistoryDemo />
            </Card>
            <StatusCard index={3} />
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

type CardProps = {
  index: number;
  title: string;
  text: string;
  children: ReactNode;
  surface: string;
  textTone?: string;
  className?: string;
  big?: boolean;
};

function Card({
  index,
  title,
  text,
  children,
  surface,
  textTone = 'text-ink-600',
  className,
  big = false,
}: CardProps) {
  return (
    <li className={cx('reveal-item', className)} style={{ '--i': index } as CSSProperties}>
      <div
        className={cx(
          'flex h-full flex-col justify-between gap-6 overflow-hidden rounded p-6 shadow-card duration-200 ease-standard motion-ok:transition-[translate,box-shadow] motion-ok:hover:-translate-y-1 motion-ok:hover:shadow-overlay',
          big && 'sm:p-8',
          surface,
        )}
      >
        <div className="flex flex-col gap-2">
          <h3 className={cx('font-semibold', big ? 'text-heading' : 'text-card-title')}>{title}</h3>
          <p className={cx('max-w-[44ch] text-small text-pretty', textTone)}>{text}</p>
        </div>
        {/* Kartu besar lebih tinggi dari teksnya, jadi peragaannya mengisi sisa
            ruang di tengah. */}
        <div className={cx(big && 'flex flex-1 flex-col justify-center')}>{children}</div>
      </div>
    </li>
  );
}
