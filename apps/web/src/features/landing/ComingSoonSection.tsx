import { Bell, ChartColumn, CreditCard, Download, type LucideIcon, Plug } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

// Fitur yang belum dibuat (docs/02, FR-14 sampai FR-18). Ditandai jelas
// supaya tidak dikira sudah ada.
const PLANNED: { icon: LucideIcon; title: string; text: string; tone: string }[] = [
  {
    icon: Bell,
    title: 'Notifikasi stok menipis',
    text: 'Lewat email dan WhatsApp',
    tone: 'text-sun-300',
  },
  {
    icon: Download,
    title: 'Impor katalog toko',
    text: 'Impor semua produk toko sekaligus, di paket Pro',
    tone: 'text-aqua-300',
  },
  {
    icon: ChartColumn,
    title: 'Laporan penjualan',
    text: 'Rekap penjualan per periode, di paket Pro',
    tone: 'text-lime-300',
  },
  {
    icon: CreditCard,
    title: 'Pembayaran langganan',
    text: 'Paket berbayar yang berjalan',
    tone: 'text-sun-300',
  },
  {
    icon: Plug,
    title: 'Sinkronisasi marketplace',
    text: 'Terhubung dengan API resmi',
    tone: 'text-aqua-300',
  },
];

export function ComingSoonSection() {
  return (
    <section aria-labelledby="segera-judul" className={cx(SECTION, 'bg-ledger text-white')}>
      <Reveal effect="none" className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <div className="reveal-item">
          <SectionHeading
            id="segera-judul"
            tone="dark"
            align="center"
            title="Rencana"
            accent="Pengembangan"
          />
        </div>
        {/* Daftar bergaris, bukan kartu. */}
        <ul className="mx-auto w-full max-w-[760px] border-t border-white/15">
          {PLANNED.map(({ icon: Icon, title, text, tone }, index) => (
            <li
              key={title}
              className="reveal-item border-b border-white/15"
              style={{ '--i': index + 1 } as CSSProperties}
            >
              <div className="group flex items-center gap-4 py-5 transition-[translate] duration-200 sm:gap-6 motion-ok:hover:translate-x-2">
                <Icon
                  size={30}
                  strokeWidth={1.6}
                  aria-hidden
                  className={cx(
                    'shrink-0 motion-ok:transition-[rotate,scale] motion-ok:duration-300 motion-ok:group-hover:-rotate-12 motion-ok:group-hover:scale-115',
                    tone,
                  )}
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-title font-semibold">{title}</h3>
                  <p className="text-small text-pretty text-ink-on-dark">{text}</p>
                  {/* Di HP di bawah teks, supaya judulnya tidak terjepit. */}
                  <p className="mt-1 text-caption font-medium text-sun-300 sm:hidden">
                    Belum tersedia
                  </p>
                </div>
                <span className="hidden shrink-0 text-caption font-medium text-ink-on-dark sm:block">
                  Belum tersedia
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
