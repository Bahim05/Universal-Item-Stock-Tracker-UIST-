import { Asterisk } from 'lucide-react';
import { cx } from '../../lib/cx';

const ITEMS = [
  'Sinkron stok',
  'Shopee',
  'Tokopedia',
  'Riwayat stok',
  'Stok masuk dan keluar',
  'Status sinkron',
];

/*
 * Pita teks berjalan. Isinya digandakan lalu digeser tepat separuh lebarnya,
 * sehingga putarannya tidak terlihat tersambung. Berhenti saat diarahkan
 * kursor dan diam dengan reduce motion. Hanya hiasan: semua istilahnya juga
 * ada di seksi lain, jadi disembunyikan dari pembaca layar.
 */
export function Marquee({ reverse = false }: { reverse?: boolean }) {
  return (
    <div aria-hidden className="group overflow-hidden bg-green-700 text-white">
      <div
        className={cx(
          'flex w-max motion-ok:animate-marquee group-hover:[animation-play-state:paused]',
          reverse && '[animation-direction:reverse]',
        )}
      >
        {['a', 'b'].map((half) => (
          <ul key={half} className="flex shrink-0 items-center">
            {['x', 'y'].flatMap((round) =>
              ITEMS.map((item) => (
                <li
                  key={`${round}-${item}`}
                  className="flex h-20 items-center gap-8 pr-8 text-marquee font-semibold whitespace-nowrap"
                >
                  {item}
                  <Asterisk size={24} className="text-green-300" />
                </li>
              )),
            )}
          </ul>
        ))}
      </div>
    </div>
  );
}
