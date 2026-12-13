import { PLANS, type PlanDefinition } from '@uist/shared';
import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { cx } from '../../lib/cx';
import { FEATURED_PLAN, planFeatures } from '../../lib/plans';
import { CountUp } from './CountUp';
import { CONTAINER, SECTION } from './layout';
import { PlanComparison } from './PlanComparison';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

export function PricingSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section id="paket" aria-labelledby="paket-judul" className={cx(SECTION, 'bg-mint-dots')}>
      <SectionDivider shape="slant" className="text-cream-100" />
      <Reveal effect="none" className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <div className="reveal-item">
          <SectionHeading id="paket-judul" title="Pilih paket yang" accent="pas" align="center" />
        </div>
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan, index) => (
            <li
              key={plan.code}
              className="reveal-item"
              style={{ '--i': index + 1 } as CSSProperties}
            >
              <PlanCard plan={plan} signedIn={signedIn} />
            </li>
          ))}
        </ul>
        <div className="reveal-item flex flex-col gap-4">
          <h3 className="text-center text-card-title font-semibold">Bandingkan paket</h3>
          <PlanComparison />
        </div>
        <p className="reveal-item text-center text-small text-ink-600">
          Ganti paket di prototype ini hanya simulasi, belum ada pembayaran
        </p>
      </Reveal>
      <SectionDivider shape="wave" position="bottom" className="text-green-900" />
    </section>
  );
}

function PlanCard({ plan, signedIn }: { plan: PlanDefinition; signedIn: boolean }) {
  const featured = plan.code === FEATURED_PLAN;

  return (
    <article
      className={cx(
        'flex h-full flex-col gap-6 rounded p-6 duration-200 ease-standard motion-ok:transition-[translate,box-shadow] motion-ok:hover:-translate-y-2 motion-ok:hover:shadow-overlay',
        featured
          ? 'bg-linear-to-br from-green-900 to-green-800 text-white shadow-overlay'
          : 'bg-linear-to-br from-paper to-mint-100 shadow-card',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-card-title font-semibold">{plan.name}</h3>
          {featured && (
            <span className="rounded-full bg-lime-300 px-2.5 py-0.5 text-caption font-semibold text-green-950 motion-ok:animate-float">
              Disarankan
            </span>
          )}
        </div>
        <p>
          <span className="font-num text-stat font-semibold tabular-nums">
            <CountUp value={plan.priceMonthly} prefix="Rp" />
          </span>
          <span className={cx('text-small', featured ? 'text-ink-on-dark' : 'text-ink-500')}>
            {' '}
            / bulan
          </span>
        </p>
      </div>

      <ul className="flex flex-1 flex-col gap-2.5 text-small">
        {planFeatures(plan).map((feature) => (
          <li key={feature.text} className="flex items-start gap-2">
            <Check
              size={16}
              aria-hidden
              className={cx('mt-0.5 shrink-0', featured ? 'text-lime-300' : 'text-green-700')}
            />
            <span>
              {feature.text}
              {feature.later && (
                <span className={featured ? 'text-ink-on-dark' : 'text-ink-500'}> (menyusul)</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {/* Semua akun baru mulai di paket Gratis, jadi ajakannya sama. */}
      <Link
        to={signedIn ? '/paket' : '/daftar'}
        className={buttonClassName(
          featured ? 'inverse' : 'outline',
          'md',
          cx('shine w-full', featured && 'focus-visible:outline-green-300'),
        )}
      >
        {signedIn ? 'Lihat paketmu' : 'Coba gratis'}
        <span className="sr-only">, paket {plan.name}</span>
      </Link>
    </article>
  );
}
