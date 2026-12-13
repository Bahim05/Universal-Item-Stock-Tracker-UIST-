import { History, PackagePlus, RefreshCw, TriangleAlert } from 'lucide-react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const FEATURES = [
  {
    icon: RefreshCw,
    title: 'Sinkron otomatis',
    text: 'Pesanan masuk di satu toko, stok di toko lain ikut berkurang dalam hitungan detik.',
  },
  {
    icon: PackagePlus,
    title: 'Stok masuk dan keluar',
    text: 'Catat restok atau penjualan di luar marketplace. Angka barunya dikirim ke semua toko.',
  },
  {
    icon: History,
    title: 'Riwayat stok',
    text: 'Setiap perubahan tercatat: kapan, berapa, dan dari mana asalnya.',
  },
  {
    icon: TriangleAlert,
    title: 'Status sinkron',
    text: 'Kalau pengiriman stok ke toko gagal, tandanya muncul dan bisa dicoba lagi.',
  },
];

export function FeaturesSection() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className={cx(SECTION, 'bg-mist-50')}>
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading id="fitur-judul" title="Satu stok, semua toko" accent="ikut." />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="group relative flex flex-col gap-4 overflow-hidden rounded-lg border border-line bg-paper p-6 shadow-card duration-200 ease-standard motion-ok:transition-[translate,box-shadow] motion-ok:hover:-translate-y-1 motion-ok:hover:shadow-overlay"
            >
              <span className="flex size-14 items-center justify-center rounded-md bg-green-700 text-white">
                <Icon size={26} aria-hidden />
              </span>
              <h3 className="text-card-title font-semibold">{title}</h3>
              <p className="text-small text-pretty text-ink-600">{text}</p>
              {/* Garis bawah pinus yang memanjang saat kartu diarahkan. */}
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-green-700 transition-transform duration-200 group-hover:scale-x-100"
              />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
