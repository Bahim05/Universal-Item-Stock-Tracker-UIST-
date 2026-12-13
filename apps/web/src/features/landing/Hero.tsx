import { PLANS } from '@uist/shared';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { SyncDemo } from '../../components/SyncDemo';
import { cx } from '../../lib/cx';
import { CONTAINER } from './layout';

// Pembuka: judul dan ajakan di kiri, peragaan sinkron stok di kanan, di atas
// foto gudang kecil yang diredupkan dengan pinus.
export function Hero({ signedIn }: { signedIn: boolean }) {
  const free = PLANS[0];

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
        className={cx(
          CONTAINER,
          // grid-cols-1 membuat kolom boleh lebih sempit dari isinya di HP.
          'grid grid-cols-1 items-center gap-14 pt-32 pb-16 lg:grid-cols-2 lg:gap-16 lg:pt-36 lg:pb-24',
        )}
      >
        <div className="motion-ok:animate-rise">
          <h1 id="pembuka-judul" className="text-hero font-semibold tracking-tight text-balance">
            Stok sama di semua <span className="text-green-300">marketplace.</span>
          </h1>
          <p className="mt-5 max-w-[44ch] text-lead text-pretty text-ink-on-dark">
            Saat pesanan masuk di salah satu marketplace, UIST akan otomatis menyesuaikan stok di
            seluruh toko.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to={signedIn ? '/dasbor' : '/daftar'}
              className={buttonClassName(
                'inverse',
                'lg',
                'focus-visible:outline-green-300 motion-ok:hover:-translate-y-px',
              )}
            >
              {signedIn ? 'Buka Dasbor' : 'Coba gratis'}
              <ArrowRight size={18} aria-hidden />
            </Link>
            <a
              href="#cara-kerja"
              className={buttonClassName(
                'outlineOnDark',
                'lg',
                'focus-visible:outline-green-300 motion-ok:hover:-translate-y-px',
              )}
            >
              Lihat cara kerja
            </a>
          </div>
          {free && (
            <p className="mt-5 text-small text-ink-on-dark">
              Paket {free.name}: {free.maxLinkedProducts} produk tertaut, {free.maxConnections}{' '}
              toko.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/15 bg-ledger p-4 shadow-overlay sm:p-7">
          <SyncDemo className="mx-auto" />
        </div>
      </div>
    </section>
  );
}
