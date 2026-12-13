import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function ClosingSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      aria-labelledby="penutup-judul"
      className={cx(SECTION, 'relative isolate overflow-hidden bg-green-950 text-white')}
    >
      <img
        src="/landing/jualan-lancar.webp"
        alt=""
        width={1600}
        height={800}
        loading="lazy"
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-green-950/72" />
      <Reveal className={cx(CONTAINER, 'flex flex-col items-center gap-8')}>
        <SectionHeading
          id="penutup-judul"
          title="Terima pesanan tanpa repot"
          accent="hitung ulang."
          description="Hubungkan toko, tautkan produk, dan biarkan stoknya mengikuti pesanan."
          align="center"
          tone="dark"
        />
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
      </Reveal>
    </section>
  );
}
