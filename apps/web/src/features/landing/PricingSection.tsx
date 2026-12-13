import { PLANS, type PlanDefinition } from '@uist/shared';
import { Check } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { cx } from '../../lib/cx';
import { FEATURED_PLAN, formatPrice, planFeatures } from '../../lib/plans';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function PricingSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section id="paket" aria-labelledby="paket-judul" className={cx(SECTION, 'bg-mist-50')}>
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading
          id="paket-judul"
          title="Pilih paket yang"
          accent="pas."
          description="Mulai dari Gratis. Naik paket kalau produk yang ditautkan bertambah."
          align="center"
        />
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan) => (
            <PlanCard key={plan.code} plan={plan} signedIn={signedIn} />
          ))}
        </ul>
        <p className="text-center text-small text-ink-500">
          Ganti paket di prototype ini hanya simulasi, belum ada pembayaran.
        </p>
      </Reveal>
    </section>
  );
}

function PlanCard({ plan, signedIn }: { plan: PlanDefinition; signedIn: boolean }) {
  const featured = plan.code === FEATURED_PLAN;

  return (
    <li
      className={cx(
        'flex flex-col gap-6 rounded-lg p-6 duration-200 ease-standard motion-ok:transition-[translate] motion-ok:hover:-translate-y-1',
        featured
          ? 'bg-green-900 text-white shadow-overlay'
          : 'border border-line bg-paper shadow-card',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-card-title font-semibold">{plan.name}</h3>
          {featured && (
            <span className="rounded-full bg-green-300 px-2.5 py-0.5 text-caption font-medium text-green-950">
              Disarankan
            </span>
          )}
        </div>
        <p>
          <span className="font-num text-stat font-semibold tabular-nums">
            {formatPrice(plan.priceMonthly)}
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
              className={cx('mt-0.5 shrink-0', featured ? 'text-green-300' : 'text-green-700')}
            />
            <span>
              {feature.text}
              {feature.later && (
                <span className={featured ? 'text-ink-on-dark' : 'text-ink-500'}> · menyusul</span>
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
          cx('w-full', featured && 'focus-visible:outline-green-300'),
        )}
      >
        {signedIn ? 'Lihat paketmu' : 'Coba gratis'}
        <span className="sr-only">, paket {plan.name}</span>
      </Link>
    </li>
  );
}
