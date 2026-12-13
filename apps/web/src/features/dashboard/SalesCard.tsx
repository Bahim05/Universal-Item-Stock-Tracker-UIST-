import { type DailySales, type DashboardSummary, MARKETPLACE_LABELS } from '@uist/shared';
import { cx } from '../../lib/cx';
import { formatNumber } from '../../lib/format';

// Dua seri grafik. Warnanya netral, bukan warna merek Shopee atau
// Tokopedia, dan bisa dibedakan lewat terang gelapnya.
const series = [
  { marketplace: 'shopee', color: 'bg-green-900' },
  { marketplace: 'tokopedia', color: 'bg-green-500' },
] as const;

const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
const dayLabel = (date: string) => weekday.format(new Date(`${date}T12:00:00`));

// Grafik unit terjual per hari dan porsi tiap toko dalam satu kartu, dengan
// sekat garis yang tidak menyentuh tepi.
export function SalesCard({ summary }: { summary: DashboardSummary }) {
  return (
    <section
      aria-labelledby="sales-title"
      className="grid rounded-xl border border-line bg-paper shadow-card lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="sales-title" className="text-title font-semibold">
            Unit terjual per hari
          </h2>
          <ul className="flex gap-4 text-caption text-ink-600">
            {series.map((s) => (
              <li key={s.marketplace} className="flex items-center gap-1.5">
                <span aria-hidden className={cx('size-2.5 rounded-full', s.color)} />
                {MARKETPLACE_LABELS[s.marketplace]}
              </li>
            ))}
          </ul>
        </div>
        <SalesChart days={summary.salesByDay} />
      </div>
      <div className="relative p-4 before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-line md:p-5 lg:before:inset-x-auto lg:before:inset-y-5 lg:before:left-0 lg:before:h-auto lg:before:w-px">
        <ShopShare summary={summary} />
      </div>
    </section>
  );
}

function SalesChart({ days }: { days: DailySales[] }) {
  const max = Math.max(1, ...days.flatMap((d) => series.map((s) => d.units[s.marketplace] ?? 0)));
  return (
    <ol className="flex h-48 items-stretch gap-1 sm:gap-3">
      {days.map((day, i) => {
        const total = series.reduce((sum, s) => sum + (day.units[s.marketplace] ?? 0), 0);
        const isToday = i === days.length - 1;
        return (
          <li key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="font-num text-caption text-ink-600 tabular-nums">{total}</span>
            <span aria-hidden className="flex w-full flex-1 items-end justify-center gap-1">
              {series.map((s) => (
                <span
                  key={s.marketplace}
                  className={cx(
                    'w-2 rounded-full transition-[height] duration-500 ease-standard sm:w-3',
                    s.color,
                  )}
                  style={{ height: `${((day.units[s.marketplace] ?? 0) / max) * 100}%` }}
                />
              ))}
            </span>
            <span
              className={cx(
                'text-caption',
                isToday ? 'font-semibold text-ink-900' : 'text-ink-500',
              )}
            >
              {dayLabel(day.date)}
            </span>
            <span className="sr-only">
              {series
                .map((s) => `${MARKETPLACE_LABELS[s.marketplace]} ${day.units[s.marketplace] ?? 0}`)
                .join(', ')}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ShopShare({ summary }: { summary: DashboardSummary }) {
  const totals = series.map((s) => ({
    ...s,
    units: summary.salesByDay.reduce((sum, d) => sum + (d.units[s.marketplace] ?? 0), 0),
  }));
  const all = totals.reduce((sum, t) => sum + t.units, 0);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-title font-semibold">Porsi per toko</h2>
      {all === 0 ? (
        <p className="text-small text-ink-500">
          Belum ada penjualan dalam {summary.periodDays} hari terakhir.
        </p>
      ) : (
        <>
          <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
            {totals.map((t) => (
              <span key={t.marketplace} className={t.color} style={{ flex: t.units }} />
            ))}
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {totals.map((t) => (
              <li key={t.marketplace} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex items-center gap-2 text-small">
                  <span aria-hidden className={cx('size-2.5 rounded-full', t.color)} />
                  {MARKETPLACE_LABELS[t.marketplace]}
                </span>
                <span className="font-num text-small whitespace-nowrap tabular-nums">
                  <span className="font-semibold">{formatNumber(t.units)}</span> unit ·{' '}
                  {Math.round((t.units / all) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
