import { type DailySales, MARKETPLACE_LABELS } from '@uist/shared';
import { useState } from 'react';
import { cx } from '../../lib/cx';
import { formatDelta, formatNumber } from '../../lib/format';
import { useElementWidth } from '../../lib/use-element-width';
import { useTween } from '../../lib/use-tween';
import { useValueChange } from '../../lib/use-value-change';
import { SERIES } from './series';

const HEIGHT = 240;
// Ruang di tepi gambar, supaya garis, titik, dan label tidak terpotong.
const PAD = { top: 16, right: 8, bottom: 30, left: 32 };

const shortDay = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
const fullDay = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});
const asDate = (day: string) => new Date(`${day}T12:00:00`);

// Batas atas sumbu dan jarak garis bantu, dibulatkan ke angka yang enak
// dibaca, dengan ruang di atas titik tertinggi.
function niceScale(max: number) {
  const target = Math.max(max, 4) * 1.15;
  const step =
    [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => target / s <= 5) ??
    Math.ceil(target / 5);
  return { step, top: step * Math.ceil(target / step) };
}

/*
 * Grafik garis unit terjual per hari, satu garis per marketplace, digambar
 * dengan SVG (gambar vektor bawaan browser). Garis bergerak halus saat
 * angkanya berubah, dan mengarahkan kursor ke satu hari menampilkan
 * rinciannya.
 */
export function SalesLineChart({ days }: { days: DailySales[] }) {
  const [frameRef, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const count = days.length;
  const values = SERIES.map((s) => days.map((d) => d.units[s.marketplace] ?? 0));
  const scale = niceScale(Math.max(...values.flat()));
  // Angka semua titik dan batas sumbu digerakkan bersama.
  const tweened = useTween([...values.flat(), scale.top]);
  const top = tweened[tweened.length - 1] || scale.top;

  const plotWidth = Math.max(width - PAD.left - PAD.right, 0);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const band = count > 0 ? plotWidth / count : 0;
  const x = (i: number) => PAD.left + band * (i + 0.5);
  const y = (v: number) => PAD.top + plotHeight * (1 - v / top);
  const ticks = Array.from(
    { length: Math.round(scale.top / scale.step) + 1 },
    (_, i) => i * scale.step,
  );
  const activeDay = active === null ? undefined : days[active];

  return (
    <div
      ref={frameRef}
      className="relative"
      style={{ height: HEIGHT }}
      onPointerLeave={() => setActive(null)}
    >
      {width > 0 && (
        <>
          <svg width={width} height={HEIGHT} aria-hidden className="block">
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-line"
                />
                <text
                  x={PAD.left - 10}
                  y={y(tick) + 4}
                  textAnchor="end"
                  className="fill-ink-500 text-caption tabular-nums"
                >
                  {tick}
                </text>
              </g>
            ))}
            {SERIES.map((s, k) => {
              const points = days
                .map((_, i) => `${x(i)},${y(tweened[k * count + i] ?? 0)}`)
                .join(' L');
              return (
                <g key={s.marketplace}>
                  <path
                    d={`M${points} L${x(count - 1)},${y(0)} L${x(0)},${y(0)} Z`}
                    className={cx(s.svgFill, 'opacity-[0.07]')}
                  />
                  <path
                    d={`M${points}`}
                    // pathLength 1 membuat animasi "tergambar" tidak perlu
                    // tahu panjang garis sebenarnya.
                    pathLength={1}
                    strokeDasharray={1}
                    fill="none"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={cx(s.stroke, 'animate-draw')}
                  />
                </g>
              );
            })}
            {days.map((day, i) => (
              <text
                key={day.date}
                x={x(i)}
                y={HEIGHT - 8}
                textAnchor="middle"
                className={cx(
                  'text-caption',
                  i === count - 1 || i === active ? 'fill-ink-900 font-semibold' : 'fill-ink-500',
                )}
              >
                {shortDay.format(asDate(day.date))}
              </text>
            ))}
          </svg>

          {SERIES.map((s, k) => {
            const value = values[k]?.[count - 1] ?? 0;
            return (
              <TodayChange
                key={s.marketplace}
                value={value}
                left={x(count - 1)}
                top={y(value)}
                color={s.fill}
              />
            );
          })}

          {activeDay && active !== null && (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute w-px bg-line-strong transition-[left] duration-200 ease-enter"
                style={{ left: x(active), top: PAD.top, height: plotHeight }}
              />
              {SERIES.map((s, k) => (
                <span
                  key={s.marketplace}
                  aria-hidden
                  className={cx(
                    'pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 animate-pop rounded-full border-2 border-paper shadow-card transition-[left,top] duration-200 ease-enter',
                    s.fill,
                  )}
                  style={{ left: x(active), top: y(values[k]?.[active] ?? 0) }}
                />
              ))}
              <Detail day={activeDay} left={x(active)} flip={active >= count / 2} />
            </>
          )}

          {/* Area sentuh per hari. Tombol, supaya bisa juga dibuka dengan
              keyboard dan diketuk di HP. */}
          {days.map((day, i) => (
            <button
              key={day.date}
              type="button"
              aria-label={describe(day)}
              className="absolute top-0 cursor-crosshair rounded-md"
              style={{ left: PAD.left + band * i, width: band, height: HEIGHT }}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
            />
          ))}
        </>
      )}
    </div>
  );
}

function describe(day: DailySales) {
  const parts = SERIES.map(
    (s) => `${MARKETPLACE_LABELS[s.marketplace]} ${day.units[s.marketplace] ?? 0} unit`,
  );
  return `${fullDay.format(asDate(day.date))}: ${parts.join(', ')}`;
}

// Kartu rincian satu hari. Berpindah ke kiri garis di paruh kanan grafik,
// supaya tidak keluar dari kartu.
function Detail({ day, left, flip }: { day: DailySales; left: number; flip: boolean }) {
  const total = SERIES.reduce((sum, s) => sum + (day.units[s.marketplace] ?? 0), 0);
  return (
    <div
      aria-hidden
      className={cx(
        'pointer-events-none absolute top-2 z-10 w-44 animate-pop rounded-lg border border-line bg-paper p-3 text-caption shadow-overlay transition-[left] duration-200 ease-enter',
        flip && '-translate-x-full',
      )}
      style={{ left: flip ? left - 14 : left + 14 }}
    >
      <p className="font-semibold">{fullDay.format(asDate(day.date))}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {SERIES.map((s) => (
          <li key={s.marketplace} className="flex items-center gap-2">
            <span className={cx('size-2.5 rounded-full border-2', s.ring)} />
            <span className="flex-1 text-ink-600">{MARKETPLACE_LABELS[s.marketplace]}</span>
            <span className="font-num font-semibold tabular-nums">
              {formatNumber(day.units[s.marketplace] ?? 0)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex justify-between border-t border-line pt-2 text-ink-600">
        Total
        <span className="font-num font-semibold text-ink-900 tabular-nums">
          {formatNumber(total)} unit
        </span>
      </p>
    </div>
  );
}

// Penanda di titik hari ini saat penjualannya berubah: titik berdenyut dan
// selisihnya, supaya kenaikan grafik tidak terlewat.
function TodayChange({
  value,
  left,
  top,
  color,
}: {
  value: number;
  left: number;
  top: number;
  color: string;
}) {
  const change = useValueChange(value);
  if (!change) return null;
  return (
    <span
      key={change.id}
      aria-hidden
      className="pointer-events-none absolute"
      style={{ left, top }}
    >
      <span
        className={cx('absolute -top-1.5 -left-1.5 size-3 animate-ping-dot rounded-full', color)}
      />
      <span
        className={cx(
          'absolute -top-1.5 -left-1.5 size-3 animate-pop rounded-full border-2 border-paper',
          color,
        )}
      />
      <span className="absolute right-2 bottom-2">
        <span className="block animate-delta rounded-full bg-ink-900 px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-white">
          {formatDelta(change.delta)}
        </span>
      </span>
    </span>
  );
}
