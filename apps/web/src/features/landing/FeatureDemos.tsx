import type { SyncStatus } from '@uist/shared';
import { CircleCheck, CircleX, LoaderCircle, RotateCw } from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { StockNumber } from '../../components/StockNumber';
import { cx } from '../../lib/cx';
import { formatDelta } from '../../lib/format';
import { WELL_IN_VIEW } from '../../lib/use-in-view';
import { useLive } from '../../lib/use-live';
import { usePrefersReducedMotion } from '../../lib/use-reduced-motion';
import { useSteps } from '../../lib/use-steps';

/*
 * Peragaan di kartu fitur. Semua berjalan di browser dengan data contoh,
 * tidak memanggil API, dan berhenti saat tidak terlihat atau reduce motion
 * aktif.
 */

// Tiga tahap per pesanan: toko asal berkurang, lalu stok UIST, lalu toko lain.
const FLOW_MS = [900, 900, 1900] as const;
const FLOW_START = 24;
const ORDERS_PER_ROUND = 8;

// Buku stok tiga baris. Sorotan turun ke baris yang baru saja berubah.
export function SyncLedgerDemo() {
  const [ref, running] = useLive<HTMLDivElement>();
  const reduceMotion = usePrefersReducedMotion();
  const step = useSteps(FLOW_MS, running);
  // Reduce motion: tampilkan keadaan sesudah sinkron, bukan di tengah jalan.
  const phase = reduceMotion ? 2 : step % 3;
  const order = Math.floor(step / 3);
  const fromShopee = order % 2 === 0;
  const before = FLOW_START - (order % ORDERS_PER_ROUND);
  const after = before - 1;

  const rows = [
    {
      name: 'Shopee',
      note: 'stok di toko',
      dot: 'border-[3px] border-chart-1',
      value: fromShopee || phase === 2 ? after : before,
    },
    {
      name: 'Stok UIST',
      note: 'stok induk',
      dot: 'bg-lime-300',
      value: phase >= 1 ? after : before,
    },
    {
      name: 'Tokopedia',
      note: 'stok di toko',
      dot: 'border-[3px] border-chart-2',
      value: !fromShopee || phase === 2 ? after : before,
    },
  ];
  const [from, to] = fromShopee ? ['Shopee', 'Tokopedia'] : ['Tokopedia', 'Shopee'];
  const active = [fromShopee ? 0 : 2, 1, fromShopee ? 2 : 0][phase] ?? 1;
  const caption = [`Pesanan masuk di ${from}`, 'Stok UIST dikurangi', `${to} ikut diperbarui`][
    phase
  ];

  return (
    // Warna tanda perubahan dibuat terang karena latarnya pinus tua.
    <div
      ref={ref}
      aria-hidden
      className="flex flex-col gap-4 [--color-danger-soft:rgb(255_155_143/0.18)] [--color-danger:var(--color-danger-on-dark)] [--color-success-soft:rgb(198_231_96/0.18)] [--color-success:var(--color-lime-300)]"
    >
      <div className="relative">
        <span
          className="absolute inset-x-0 top-0 h-20 rounded bg-linear-to-r from-lime-300/25 via-aqua-300/10 to-transparent motion-ok:transition-[translate] motion-ok:duration-500 motion-ok:ease-enter"
          style={{ translate: `0 ${active * 100}%` }}
        />
        <ul className="relative">
          {rows.map((row, index) => (
            <li
              key={row.name}
              className="flex h-20 items-center justify-between gap-4 border-b border-white/10 px-3 last:border-b-0"
            >
              <span className="flex items-center gap-3">
                <span className={cx('size-3 shrink-0 rounded-full', row.dot)} />
                <span className="flex flex-col">
                  <span className="text-body font-semibold">{row.name}</span>
                  <span className="text-caption text-ink-on-dark">{row.note}</span>
                </span>
              </span>
              <StockNumber
                value={row.value}
                deltaSide="left"
                className={
                  index === 1
                    ? 'text-[3.25rem] leading-none text-lime-300'
                    : 'text-[2.5rem] leading-none'
                }
              />
            </li>
          ))}
        </ul>
      </div>
      <p key={caption} className="px-3 text-small font-medium text-lime-300 motion-ok:animate-rise">
        {caption}
      </p>
    </div>
  );
}

// Stok masuk dan keluar bergantian.
const IN_OUT = [
  { delta: 12, note: 'Restok dari pemasok' },
  { delta: -2, note: 'Terjual di toko offline' },
  { delta: -1, note: 'Sampel untuk foto' },
  { delta: 6, note: 'Retur masuk gudang' },
  { delta: -15, note: 'Pesanan borongan' },
] as const;
const IN_OUT_MS = [2400] as const;

export function StockInOutDemo() {
  const [ref, running] = useLive<HTMLDivElement>();
  const step = useSteps(IN_OUT_MS, running);
  // Nilai dihitung ulang dari awal tiap putaran, jumlah deltanya nol.
  const value = IN_OUT.slice(0, (step % IN_OUT.length) + 1).reduce((sum, e) => sum + e.delta, 40);
  const entry = IN_OUT[step % IN_OUT.length] ?? IN_OUT[0];

  return (
    <div
      ref={ref}
      aria-hidden
      className="flex items-end justify-between gap-3 border-t border-green-950/15 pt-4"
    >
      <div className="min-w-0">
        <p key={step} className="truncate text-small font-semibold motion-ok:animate-rise">
          {entry.note}
        </p>
        <p className="text-caption text-ink-600">Kopi Robusta 250 g</p>
      </div>
      <StockNumber value={value} deltaSide="left" className="text-[2.75rem] leading-none" />
    </div>
  );
}

// Baris riwayat yang terus bertambah di atas.
const HISTORY = [
  { label: 'Pesanan Shopee', delta: -1 },
  { label: 'Stok masuk', delta: 12 },
  { label: 'Pesanan Tokopedia', delta: -2 },
  { label: 'Stok keluar', delta: -1 },
  { label: 'Pesanan dibatalkan', delta: 2 },
] as const;
const HISTORY_MS = [2000] as const;

export function HistoryDemo() {
  const [ref, running] = useLive<HTMLDivElement>();
  const step = useSteps(HISTORY_MS, running);
  // Empat baris terbaru, paling atas paling baru. Yang keempat terpotong dan
  // ikut turun keluar saat daftar bergeser.
  const rows = [step + 3, step + 2, step + 1, step].map((n) => ({
    key: n,
    entry: HISTORY[n % HISTORY.length] ?? HISTORY[0],
  }));

  return (
    <div ref={ref} aria-hidden className="h-[8.25rem] overflow-hidden border-t border-green-950/15">
      <ul key={step} className={cx(step > 0 && 'motion-ok:animate-shift')}>
        {rows.map(({ key, entry }) => (
          <li
            key={key}
            className="flex h-11 items-center justify-between gap-3 border-b border-green-950/10"
          >
            <span className="truncate text-small font-medium">{entry.label}</span>
            <span
              className={cx(
                'font-num text-body font-semibold tabular-nums',
                entry.delta > 0 ? 'text-success' : 'text-danger',
              )}
            >
              {formatDelta(entry.delta)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  synced: 'Tersinkron',
  pending: 'Mengirim ulang',
  failed: 'Gagal sinkron',
};
const NEXT_STATUS: Record<SyncStatus, SyncStatus> = {
  synced: 'failed',
  failed: 'pending',
  pending: 'synced',
};

// Gagal pertama datang cepat setelah kartunya terlihat, supaya tidak
// terlewat saat orang menggulir. Putaran berikutnya lebih santai.
const STATUS_MS = { firstFail: 500, nextFail: 2000, failed: 2400, pending: 900 };

/*
 * Kartu status sinkron: seluruh kartunya adalah peragaan. Saat gagal, kartu
 * langsung memerah, bergetar, dan berkilat, lalu kembali setelah dicoba lagi.
 */
export function StatusCard({ index }: { index: number }) {
  const [ref, running] = useLive<HTMLLIElement>({ rootMargin: WELL_IN_VIEW });
  const [status, setStatus] = useState<SyncStatus>('synced');
  const failed = status === 'failed';
  // Sudah pernah gagal sejak kartunya terakhir masuk layar.
  const hasFailed = useRef(false);

  useEffect(() => {
    if (status === 'failed') hasFailed.current = true;
    if (!running) hasFailed.current = false;
    const autoDelay = {
      synced: hasFailed.current ? STATUS_MS.nextFail : STATUS_MS.firstFail,
      failed: STATUS_MS.failed,
      pending: STATUS_MS.pending,
    }[status];
    // Mengirim ulang selalu selesai, juga saat peragaan otomatis berhenti.
    const delay = status === 'pending' || running ? autoDelay : null;
    if (delay === null) return;
    const timer = window.setTimeout(() => setStatus(NEXT_STATUS[status]), delay);
    return () => window.clearTimeout(timer);
  }, [status, running]);

  const Icon = failed ? CircleX : status === 'pending' ? LoaderCircle : CircleCheck;

  return (
    <li
      ref={ref}
      className="reveal-item md:col-span-2 lg:col-span-3"
      style={{ '--i': index } as CSSProperties}
    >
      <div
        className={cx(
          'relative isolate flex flex-col gap-6 overflow-hidden rounded bg-linear-to-br from-paper to-mint-200 p-6 shadow-card sm:p-8 lg:flex-row lg:items-center lg:justify-between',
          failed && 'text-white shadow-overlay motion-ok:animate-shake',
        )}
      >
        {/* Lapisan merah: muncul seketika, hilang pelan. */}
        <span
          aria-hidden
          className={cx(
            'absolute inset-0 -z-10 bg-linear-to-br from-danger to-danger-deep',
            failed ? 'opacity-100' : 'opacity-0 transition-opacity duration-700',
          )}
        />
        {failed && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-white opacity-0 motion-ok:animate-flash"
          />
        )}
        <div className="flex flex-col gap-2 lg:max-w-sm">
          <h3 className="text-card-title font-semibold">Status sinkron</h3>
          <p className={cx('text-small text-pretty', !failed && 'text-ink-600')}>
            Kalau pengiriman stok ke toko gagal, tandanya muncul dan bisa dicoba lagi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <div className="flex items-center gap-4">
            <img
              src="/products/paper-cup.png"
              alt=""
              className="size-24 shrink-0 object-contain drop-shadow-lg sm:size-28"
            />
            <div>
              <p className="text-title font-semibold">Paper Cup 8 oz</p>
              <p className="text-small opacity-80">Tokopedia</p>
              <p
                className={cx(
                  'mt-2 flex items-center gap-2 text-body font-semibold',
                  status === 'synced' && 'text-success',
                  status === 'pending' && 'text-pending',
                )}
              >
                <Icon
                  size={20}
                  aria-hidden
                  className={cx(status === 'pending' && 'motion-ok:animate-spin')}
                />
                {STATUS_TEXT[status]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStatus(failed ? 'pending' : 'failed')}
            disabled={status === 'pending'}
            className={cx(
              'inline-flex h-12 items-center gap-2 rounded-full px-6 font-medium whitespace-nowrap transition-[background-color,color,opacity,transform] duration-150 disabled:opacity-50 motion-ok:active:scale-95',
              failed
                ? 'bg-white text-danger hover:bg-cream-100'
                : 'border border-green-900/30 text-green-950 hover:bg-white/70',
            )}
          >
            {failed ? <RotateCw size={18} aria-hidden /> : <CircleX size={18} aria-hidden />}
            {failed ? 'Coba lagi' : 'Simulasikan gagal'}
          </button>
        </div>
      </div>
    </li>
  );
}
