import { Asterisk } from 'lucide-react';
import { cx } from '../../lib/cx';

// Dua pita yang berjalan berlawanan arah.
const BANDS = [
  {
    items: ['Sinkron stok', 'Shopee', 'Tokopedia', 'Riwayat stok', 'Status sinkron'],
    className: 'bg-linear-to-r from-green-900 via-green-800 to-green-700 text-white shadow-card',
    reverse: false,
  },
  {
    items: ['Cegah oversell', 'Stok masuk', 'Stok keluar', 'Satu stok induk', 'Mulai gratis'],
    className: 'bg-linear-to-r from-lime-200 via-lime-300 to-aqua-300 text-green-950 shadow-card',
    reverse: true,
  },
];

/*
 * Dua pita teks miring. Isi tiap pita digandakan lalu digeser tepat separuh
 * lebarnya, sehingga putarannya tidak terlihat tersambung. Berhenti saat
 * diarahkan kursor dan diam dengan reduce motion. Hanya hiasan: istilahnya
 * ada di seksi lain, jadi disembunyikan dari pembaca layar.
 */
export function Marquee() {
  return (
    <div aria-hidden className="overflow-hidden bg-cream-100 py-6 lg:py-10">
      <div className="-mx-[4%] flex -rotate-2 flex-col gap-2 py-4">
        {BANDS.map(({ items, className, reverse }) => (
          <div key={items[0]} className={cx('group overflow-hidden', className)}>
            <div
              className={cx(
                'flex w-max motion-ok:animate-marquee group-hover:[animation-play-state:paused]',
                reverse && '[animation-direction:reverse]',
              )}
            >
              {['a', 'b'].map((half) => (
                <ul key={half} className="flex shrink-0 items-center">
                  {/* Tiga putaran per paruh, supaya tidak ada celah di monitor lebar. */}
                  {['x', 'y', 'z'].flatMap((round) =>
                    items.map((item) => (
                      <li
                        key={`${round}-${item}`}
                        className="flex h-14 items-center gap-8 pr-8 text-marquee font-semibold whitespace-nowrap lg:h-16"
                      >
                        {item}
                        <Asterisk size={24} />
                      </li>
                    )),
                  )}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
