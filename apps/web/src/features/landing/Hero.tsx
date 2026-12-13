import { ArrowRight, Check, type LucideIcon, ShoppingBag } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { SyncDemo } from '../../components/SyncDemo';
import { cx } from '../../lib/cx';
import { CONTAINER } from './layout';
import { SectionDivider } from './SectionDivider';

const TITLE_WORDS = ['Stok', 'sama', 'di', 'semua', 'marketplace'];

type Note = {
  icon: LucideIcon;
  title: string;
  detail: string;
  tone: string;
  position: string;
  // Giliran dalam detik; satu putaran animasi notif 9 detik.
  delay: number;
};

// Notifikasi contoh yang melayang di sekitar peragaan, seperti pesanan yang
// terus masuk. Hanya hiasan.
const NOTES: Note[] = [
  {
    icon: ShoppingBag,
    title: 'Pesanan baru di Tokopedia',
    detail: 'Kopi Susu Aren, 1 botol',
    tone: 'bg-aqua-300',
    position: '-top-16 -right-3',
    delay: 0,
  },
  {
    icon: ShoppingBag,
    title: 'Pesanan baru di Shopee',
    detail: 'Pouch Kraft, 3 pak',
    tone: 'bg-lime-300',
    position: '-top-16 -left-8',
    delay: 3,
  },
  {
    icon: Check,
    title: 'Stok tersinkron',
    detail: 'Paper Cup 8 oz',
    tone: 'bg-sun-300',
    position: '-right-4 -bottom-9',
    delay: 6,
  },
];

// Pembuka: judul yang muncul per kata dan ajakan di kiri, peragaan sinkron
// stok di kanan, di atas foto gudang yang diredupkan pinus dan cahaya yang
// bergerak pelan.
export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      aria-labelledby="pembuka-judul"
      className="relative isolate overflow-hidden bg-green-950 text-white"
    >
      <img
        src="/landing/gudang-stok.webp"
        alt=""
        width={1920}
        height={1281}
        className="absolute inset-0 -z-20 size-full object-cover motion-ok:animate-settle"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-green-950/95 via-green-950/80 to-green-950/45"
      />
      <div
        aria-hidden
        className="absolute -top-48 -left-40 -z-10 size-[40rem] rounded-full bg-[radial-gradient(closest-side,rgb(51_195_176/0.4),transparent)] motion-ok:animate-drift"
      />
      <div
        aria-hidden
        className="absolute -right-32 -bottom-40 -z-10 size-[36rem] rounded-full bg-[radial-gradient(closest-side,rgb(198_231_96/0.28),transparent)] motion-ok:animate-drift [animation-delay:-9s] [animation-direction:reverse]"
      />

      <div
        className={cx(
          CONTAINER,
          // grid-cols-1 membuat kolom boleh lebih sempit dari isinya di HP.
          'grid grid-cols-1 items-center gap-14 pt-32 pb-24 lg:grid-cols-2 lg:gap-16 lg:pt-36 lg:pb-36',
        )}
      >
        <div>
          <h1 id="pembuka-judul" className="text-hero font-semibold tracking-tight text-balance">
            {TITLE_WORDS.map((word, index) => (
              <Fragment key={word}>
                <span
                  className={cx(
                    'inline-block motion-ok:animate-word',
                    index === TITLE_WORDS.length - 1 && 'text-sun-300',
                  )}
                  style={{ animationDelay: `${150 + index * 110}ms` }}
                >
                  {word}
                </span>{' '}
              </Fragment>
            ))}
          </h1>
          <p className="mt-5 max-w-[44ch] text-lead text-pretty text-ink-on-dark motion-ok:animate-rise [animation-delay:750ms]">
            Saat pesanan masuk di salah satu marketplace, UIST akan otomatis menyesuaikan stok di
            seluruh toko
          </p>
          <div className="mt-8 flex flex-col gap-3 motion-ok:animate-rise [animation-delay:900ms] sm:flex-row">
            {/* Kalau sudah login, "Buka Dasbor" sudah ada di header. */}
            {!signedIn && (
              <Link
                to="/daftar"
                className={buttonClassName(
                  'inverse',
                  'lg',
                  'shine focus-visible:outline-green-300 motion-ok:hover:-translate-y-0.5',
                )}
              >
                Coba gratis
                <ArrowRight size={18} aria-hidden />
              </Link>
            )}
            <a
              href="#cara-kerja"
              className={buttonClassName(
                'outlineOnDark',
                'lg',
                'focus-visible:outline-green-300 motion-ok:hover:-translate-y-0.5',
              )}
            >
              Lihat cara kerja
            </a>
          </div>
        </div>

        <div className="relative motion-ok:animate-rise [animation-delay:400ms]">
          {/* Bayangan gelap lembut tanpa bingkai, supaya peragaan terbaca di
              atas foto. */}
          <div
            aria-hidden
            className="absolute -inset-10 -z-10 bg-[radial-gradient(closest-side,rgb(5_39_37/0.85),transparent)]"
          />
          <SyncDemo className="mx-auto" />
          {NOTES.map((note) => (
            <FloatingNote key={note.title} {...note} />
          ))}
        </div>
      </div>

      <SectionDivider shape="wave" position="bottom" className="text-cream-100" />
    </section>
  );
}

function FloatingNote({ icon: Icon, title, detail, tone, position, delay }: Note) {
  return (
    <div
      aria-hidden
      className={cx(
        'pointer-events-none absolute z-10 hidden items-center gap-3 rounded bg-paper py-2.5 pr-4 pl-3 text-ink-900 shadow-overlay motion-ok:animate-notif sm:motion-ok:flex',
        position,
      )}
      style={{ animationDelay: `${delay}s` }}
    >
      <span
        className={cx(
          'flex size-9 shrink-0 items-center justify-center rounded-full text-green-950',
          tone,
        )}
      >
        <Icon size={18} />
      </span>
      <span className="flex flex-col">
        <span className="text-small font-semibold whitespace-nowrap">{title}</span>
        <span className="text-caption text-ink-500 whitespace-nowrap">{detail}</span>
      </span>
    </div>
  );
}
