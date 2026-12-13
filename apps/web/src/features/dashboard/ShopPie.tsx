import { type DailySales, MARKETPLACE_LABELS, type Marketplace } from '@uist/shared';
import { useState } from 'react';
import { cx } from '../../lib/cx';
import { formatNumber } from '../../lib/format';
import { useTween } from '../../lib/use-tween';
import { SERIES } from './series';

const SIZE = 180;
const CENTER = SIZE / 2;
// Sisa ruang di sekeliling lingkaran dipakai saat irisan terangkat.
const RADIUS = 80;
const LIFT = 8;

const point = (angle: number, radius: number) => ({
  x: CENTER + radius * Math.cos(angle),
  y: CENTER + radius * Math.sin(angle),
});

function slicePath(start: number, end: number) {
  const a = point(start, RADIUS);
  const b = point(end, RADIUS);
  const large = end - start > Math.PI ? 1 : 0;
  return `M${CENTER},${CENTER} L${a.x},${a.y} A${RADIUS},${RADIUS} 0 ${large} 1 ${b.x},${b.y} Z`;
}

/*
 * Porsi penjualan tiap toko sebagai pie chart. Irisan yang diarahkan (lewat
 * grafik atau daftar di bawahnya) terangkat dan yang lain meredup.
 */
export function ShopPie({ days, periodDays }: { days: DailySales[]; periodDays: number }) {
  const [active, setActive] = useState<Marketplace | null>(null);
  const units = SERIES.map((s) => days.reduce((sum, d) => sum + (d.units[s.marketplace] ?? 0), 0));
  const tweened = useTween(units);
  const all = units.reduce((sum, u) => sum + u, 0);

  if (all === 0) {
    return (
      <p className="text-small text-ink-500">
        Belum ada penjualan dalam {periodDays} hari terakhir.
      </p>
    );
  }

  const tweenedAll = tweened.reduce((sum, u) => sum + u, 0) || 1;
  let angle = -Math.PI / 2;
  const slices = SERIES.map((s, i) => {
    const share = (tweened[i] ?? 0) / tweenedAll;
    const start = angle;
    angle += share * 2 * Math.PI;
    const value = units[i] ?? 0;
    return {
      ...s,
      start,
      end: angle,
      share,
      units: value,
      percent: Math.round((value / all) * 100),
    };
  });
  const current = slices.find((s) => s.marketplace === active);
  const tip = current && point((current.start + current.end) / 2, RADIUS * 0.55);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" onPointerLeave={() => setActive(null)}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden
          className="animate-pop"
        >
          {slices.map((slice) => {
            if (slice.share <= 0) return null;
            const mid = (slice.start + slice.end) / 2;
            const lifted = active === slice.marketplace;
            const props = {
              className: cx(
                slice.svgFill,
                'cursor-pointer stroke-paper transition-[transform,opacity] duration-300 ease-enter',
                active !== null && !lifted && 'opacity-40',
              ),
              strokeWidth: 2,
              style: {
                transform: lifted
                  ? `translate(${Math.cos(mid) * LIFT}px, ${Math.sin(mid) * LIFT}px)`
                  : 'none',
              },
              onPointerEnter: () => setActive(slice.marketplace),
            };
            // Satu toko 100%: busur dari titik ke titik yang sama tidak
            // tergambar, jadi dipakai lingkaran penuh.
            return slice.share > 0.999 ? (
              <circle key={slice.marketplace} cx={CENTER} cy={CENTER} r={RADIUS} {...props} />
            ) : (
              <path key={slice.marketplace} d={slicePath(slice.start, slice.end)} {...props} />
            );
          })}
        </svg>
        {current && tip && (
          <p
            aria-hidden
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 animate-pop rounded-md bg-ink-900 px-2.5 py-1.5 text-caption whitespace-nowrap text-white shadow-overlay"
            style={{ left: tip.x, top: tip.y }}
          >
            {MARKETPLACE_LABELS[current.marketplace]} {current.percent}%
          </p>
        )}
      </div>
      <ul className="flex w-full flex-col divide-y divide-line">
        {slices.map((slice) => (
          <li key={slice.marketplace}>
            <button
              type="button"
              className={cx(
                'flex w-full items-center justify-between gap-3 rounded-md px-2 py-2.5 text-small transition-colors duration-150',
                active === slice.marketplace && 'bg-mist-50',
              )}
              onPointerEnter={() => setActive(slice.marketplace)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(slice.marketplace)}
              onBlur={() => setActive(null)}
            >
              <span className="flex items-center gap-2">
                <span aria-hidden className={cx('size-3 rounded-full border-2', slice.ring)} />
                {MARKETPLACE_LABELS[slice.marketplace]}
              </span>
              <span className="font-num whitespace-nowrap tabular-nums">
                <span className="font-semibold">{formatNumber(slice.units)}</span> unit ·{' '}
                {slice.percent}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
