import { Link2, RefreshCw, Store, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx';
import { usePrefersReducedMotion } from '../../lib/use-reduced-motion';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const STEPS = [
  {
    icon: UserPlus,
    title: 'Daftar',
    text: 'Buat akun dengan email dan nama usahamu',
  },
  {
    icon: Store,
    title: 'Hubungkan toko',
    text: 'Izinkan UIST mengakses toko Shopee dan Tokopedia',
  },
  {
    icon: Link2,
    title: 'Tautkan produk',
    text: 'Pasangkan produkmu dengan listing di tiap toko',
  },
  {
    icon: RefreshCw,
    title: 'Stok tersinkron',
    text: 'Pesanan masuk, stok di toko lain ikut berubah',
  },
];

export function StepsSection() {
  const list = useRef<HTMLOListElement>(null);
  const across = useRef<HTMLSpanElement>(null);
  const down = useRef<HTMLSpanElement>(null);
  const [reached, setReached] = useState(0);
  const reduceMotion = usePrefersReducedMotion();

  // Garis penghubung terisi mengikuti gulir, dan tiap langkah menyala saat
  // garisnya sampai. Dengan reduce motion semuanya langsung terisi.
  useEffect(() => {
    let frame = 0;
    const paint = (progress: number) => {
      if (across.current) across.current.style.transform = `scaleX(${progress})`;
      if (down.current) down.current.style.transform = `scaleY(${progress})`;
      setReached(progress <= 0 ? 0 : Math.floor(progress * (STEPS.length - 1) + 0.1) + 1);
    };
    if (reduceMotion) {
      paint(1);
      return;
    }
    const update = () => {
      frame = 0;
      const node = list.current;
      if (!node) return;
      const box = node.getBoundingClientRect();
      const start = window.innerHeight * 0.82;
      const distance = window.innerHeight * 0.3 + box.height * 0.6;
      paint(Math.min(Math.max((start - box.top) / distance, 0), 1));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [reduceMotion]);

  return (
    <section
      id="cara-kerja"
      aria-labelledby="cara-judul"
      className={cx(SECTION, 'bg-cream-ledger')}
    >
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-14')}>
        <SectionHeading
          id="cara-judul"
          tone="cream"
          title="Mulai dalam empat"
          accent="langkah"
          align="center"
        />
        <div className="relative">
          {/* Garis penghubung: mendatar di layar lebar, tegak di layar kecil. */}
          <span aria-hidden className="absolute top-10 left-[12.5%] hidden h-1 w-3/4 lg:block">
            <span className="absolute inset-0 rounded-full bg-cream-200" />
            <span
              ref={across}
              className="absolute inset-0 origin-left rounded-full bg-linear-to-r from-green-700 to-lime-400"
              style={{ transform: 'scaleX(0)' }}
            />
          </span>
          <span aria-hidden className="absolute top-10 bottom-10 left-[38px] w-1 lg:hidden">
            <span className="absolute inset-0 rounded-full bg-cream-200" />
            <span
              ref={down}
              className="absolute inset-0 origin-top rounded-full bg-linear-to-b from-green-700 to-lime-400"
              style={{ transform: 'scaleY(0)' }}
            />
          </span>

          <ol ref={list} className="relative flex flex-col gap-10 lg:grid lg:grid-cols-4 lg:gap-8">
            {STEPS.map(({ icon: Icon, title, text }, index) => {
              const lit = index < reached;
              return (
                <li
                  key={title}
                  className="group flex items-start gap-5 lg:flex-col lg:items-center lg:gap-3 lg:text-center"
                >
                  <span
                    className={cx(
                      'relative flex size-20 shrink-0 items-center justify-center rounded-full border-4 border-cream-100 text-green-950 transition-[background-color,scale,color] duration-500 ease-enter',
                      lit
                        ? 'bg-linear-to-br from-lime-200 to-aqua-300 shadow-card'
                        : 'scale-90 bg-cream-200 text-ink-500',
                    )}
                  >
                    <Icon
                      size={30}
                      aria-hidden
                      className="motion-ok:transition-[rotate,scale] motion-ok:duration-300 motion-ok:group-hover:rotate-12 motion-ok:group-hover:scale-110"
                    />
                    <span
                      aria-hidden
                      className="absolute -top-1 -right-2 flex size-8 items-center justify-center rounded-full border-2 border-cream-100 bg-green-900 font-num text-small font-semibold text-white"
                    >
                      {index + 1}
                    </span>
                  </span>
                  <div className="flex flex-col gap-2 pt-2 lg:items-center lg:pt-0">
                    <h3 className="text-card-title font-semibold">{title}</h3>
                    <p className="max-w-[28ch] text-small text-pretty text-ink-600">{text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </Reveal>
    </section>
  );
}
