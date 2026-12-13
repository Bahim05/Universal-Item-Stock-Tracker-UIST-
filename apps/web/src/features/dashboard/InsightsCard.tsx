import { type DashboardSummary, MARKETPLACE_LABELS } from '@uist/shared';
import { CircleCheck, CircleX } from 'lucide-react';
import { type ReactNode, useMemo } from 'react';
import { Link } from 'react-router';
import { cx } from '../../lib/cx';
import { formatNumber, formatWhen } from '../../lib/format';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { ProductThumb } from '../products/parts';

// Tiga ringkasan dalam satu kartu: perkiraan stok habis, produk terlaris,
// dan status toko. Sekat garisnya tidak menyentuh tepi kartu.
export function InsightsCard({ summary }: { summary: DashboardSummary }) {
  return (
    <div className="grid rounded-xl border border-line bg-paper shadow-card lg:grid-cols-3">
      <Column title="Perkiraan stok habis">
        <Forecasts summary={summary} />
      </Column>
      <Column title="Produk terlaris" divided>
        <TopProducts summary={summary} />
      </Column>
      <Column title="Status toko" divided>
        <Shops summary={summary} />
      </Column>
    </div>
  );
}

function Column({
  title,
  divided = false,
  children,
}: {
  title: string;
  divided?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cx(
        'relative flex flex-col gap-3 p-4 md:p-5',
        // Di HP kolom menumpuk (garis datar), di layar lebar berjajar
        // (garis tegak).
        divided &&
          'before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-line lg:before:inset-x-auto lg:before:inset-y-5 lg:before:left-0 lg:before:h-auto lg:before:w-px',
      )}
    >
      <h2 className="text-title font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Forecasts({ summary }: { summary: DashboardSummary }) {
  const rows = useMemo(
    () => summary.forecasts.map((f) => [f.productId, `${f.stock}|${f.daysLeft}`] as const),
    [summary.forecasts],
  );
  const flashKeys = useFlashOnChange(rows);
  if (summary.forecasts.length === 0) {
    return <p className="text-small text-ink-500">Belum cukup data penjualan.</p>;
  }
  return (
    <>
      <ul className="flex flex-col divide-y divide-line">
        {summary.forecasts.map((f) => (
          <li
            key={f.productId}
            className={cx(
              'flex items-center justify-between gap-3 py-2.5 transition-transform duration-200 ease-enter motion-ok:hover:translate-x-1',
              flashKeys.has(f.productId) && 'animate-row-flash',
            )}
          >
            <Link
              to={`/produk/${f.productId}`}
              className="group flex min-w-0 flex-1 items-center gap-3"
            >
              <ProductThumb name={f.productName} image={f.imagePath} size="sm" />
              <span className="min-w-0">
                <span className="line-clamp-2 text-small font-medium group-hover:underline">
                  {f.productName}
                </span>
                <span className="block text-caption text-ink-500">
                  sisa {formatNumber(f.stock)}
                </span>
              </span>
            </Link>
            <span
              className={cx(
                'shrink-0 text-small font-medium whitespace-nowrap',
                f.daysLeft === 0
                  ? 'text-danger'
                  : f.daysLeft <= 3
                    ? 'text-warning'
                    : 'text-ink-600',
              )}
            >
              {f.daysLeft === 0 ? 'Habis' : `± ${formatNumber(f.daysLeft)} hari`}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-caption text-ink-500">
        Dari rata-rata penjualan {summary.periodDays} hari terakhir.
      </p>
    </>
  );
}

function TopProducts({ summary }: { summary: DashboardSummary }) {
  const [first] = summary.topProducts;
  if (!first) {
    return (
      <p className="text-small text-ink-500">
        Belum ada penjualan dalam {summary.periodDays} hari terakhir.
      </p>
    );
  }
  return (
    <ol className="flex flex-col gap-3">
      {summary.topProducts.map((p) => (
        <li
          key={p.productId}
          className="group flex items-center gap-3 transition-transform duration-200 ease-enter motion-ok:hover:translate-x-1"
        >
          <ProductThumb name={p.productName} image={p.imagePath} size="sm" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <Link
                to={`/produk/${p.productId}`}
                className="line-clamp-2 text-small font-medium hover:underline"
              >
                {p.productName}
              </Link>
              <span className="shrink-0 font-num text-small whitespace-nowrap tabular-nums">
                {formatNumber(p.units)} unit
              </span>
            </div>
            <span
              aria-hidden
              className="h-1.5 rounded-full bg-green-100 transition-[height] duration-200 ease-enter motion-ok:group-hover:h-2.5"
            >
              <span
                className="block h-full rounded-full bg-green-700 transition-[width] duration-700 ease-enter"
                style={{ width: `${(p.units / first.units) * 100}%` }}
              />
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Shops({ summary }: { summary: DashboardSummary }) {
  if (summary.shops.length === 0) {
    return (
      <p className="text-small text-ink-500">
        Belum ada toko terhubung.{' '}
        <Link to="/marketplace" className="font-medium text-green-700 underline">
          Hubungkan toko
        </Link>
      </p>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-line">
      {summary.shops.map((shop) => {
        const failed = shop.failedCount > 0;
        const Icon = failed ? CircleX : CircleCheck;
        return (
          <li key={shop.connectionId} className="group flex items-start gap-2.5 py-2.5">
            <Icon
              size={18}
              aria-hidden
              className={cx(
                'mt-0.5 shrink-0 transition-transform duration-200 ease-enter motion-ok:group-hover:scale-125',
                failed ? 'text-danger' : 'text-success',
              )}
            />
            <div className="min-w-0">
              <p className="text-small font-medium">
                {MARKETPLACE_LABELS[shop.marketplace]} ·{' '}
                {failed
                  ? `${shop.failedCount} gagal sinkron`
                  : `${shop.linkedCount} produk tersinkron`}
              </p>
              <p className="text-caption text-ink-500">
                {shop.lastOrderAt
                  ? `Pesanan terakhir ${formatWhen(shop.lastOrderAt)}`
                  : `Belum ada pesanan ${summary.periodDays} hari ini`}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
