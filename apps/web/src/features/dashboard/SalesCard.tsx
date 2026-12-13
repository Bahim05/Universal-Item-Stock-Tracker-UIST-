import { type DashboardSummary, MARKETPLACE_LABELS } from '@uist/shared';
import { cx } from '../../lib/cx';
import { SalesLineChart } from './SalesLineChart';
import { ShopPie } from './ShopPie';
import { SERIES } from './series';

// Grafik unit terjual per hari dan porsi tiap toko dalam satu kartu, dengan
// sekat garis yang tidak menyentuh tepi.
export function SalesCard({ summary }: { summary: DashboardSummary }) {
  return (
    <section
      aria-labelledby="sales-title"
      className="grid rounded-xl border border-line bg-paper shadow-card lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]"
    >
      <div className="flex min-w-0 flex-col gap-4 p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="sales-title" className="text-title font-semibold">
            Unit terjual per hari
          </h2>
          <ul className="flex gap-4 text-small text-ink-600">
            {SERIES.map((s) => (
              <li key={s.marketplace} className="flex items-center gap-2">
                <span aria-hidden className={cx('size-3 rounded-full border-2', s.ring)} />
                {MARKETPLACE_LABELS[s.marketplace]}
              </li>
            ))}
          </ul>
        </div>
        <SalesLineChart days={summary.salesByDay} />
      </div>
      <div className="relative flex flex-col gap-4 p-4 before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-line md:p-5 lg:before:inset-x-auto lg:before:inset-y-5 lg:before:left-0 lg:before:h-auto lg:before:w-px">
        <h2 className="text-title font-semibold">Porsi per toko</h2>
        <ShopPie days={summary.salesByDay} periodDays={summary.periodDays} />
      </div>
    </section>
  );
}
