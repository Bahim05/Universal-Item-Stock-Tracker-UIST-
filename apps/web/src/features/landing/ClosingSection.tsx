import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

export function ClosingSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      aria-labelledby="penutup-judul"
      className={cx(SECTION, 'isolate overflow-hidden bg-green-950 text-white')}
    >
      <img
        src="/landing/jualan-lancar.webp"
        alt=""
        width={1600}
        height={800}
        loading="lazy"
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      {/* 80%: teks redup tetap lolos kontras walaupun di atas bagian foto yang
          terang. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-green-950/80" />
      <div
        aria-hidden
        className="absolute -bottom-32 left-[8%] -z-10 size-[30rem] rounded-full bg-[radial-gradient(closest-side,rgb(255_191_54/0.35),transparent)] motion-ok:animate-drift"
      />
      <div
        aria-hidden
        className="absolute -top-24 right-[6%] -z-10 size-[28rem] rounded-full bg-[radial-gradient(closest-side,rgb(51_195_176/0.45),transparent)] motion-ok:animate-drift [animation-delay:-7s] [animation-direction:reverse]"
      />
      <SectionDivider shape="slant" className="text-mint-100" />
      <Reveal className={cx(CONTAINER, 'flex flex-col items-center gap-8')}>
        <SectionHeading
          id="penutup-judul"
          title="Terima pesanan tanpa repot"
          accent="hitung ulang"
          description="Hubungkan toko, tautkan produk, dan biarkan stoknya mengikuti pesanan"
          align="center"
          tone="dark"
        />
        <Link
          to={signedIn ? '/dasbor' : '/daftar'}
          className={buttonClassName(
            'inverse',
            'lg',
            'shine focus-visible:outline-green-300 motion-ok:hover:-translate-y-0.5',
          )}
        >
          {signedIn ? 'Buka Dasbor' : 'Coba gratis'}
          <ArrowRight size={18} aria-hidden />
        </Link>
      </Reveal>
    </section>
  );
}
