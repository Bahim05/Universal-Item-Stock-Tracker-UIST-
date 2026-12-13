import { useQuery } from '@tanstack/react-query';
import { type DashboardSummary, type FailedListing, MARKETPLACE_LABELS } from '@uist/shared';
import { ArrowRight, CircleX, RotateCw } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { LoadError } from '../../components/LoadError';
import { Skeleton } from '../../components/Skeleton';
import { type StockLevel, StockNumber } from '../../components/StockNumber';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { cx } from '../../lib/cx';
import { formatNumber, formatWhen } from '../../lib/format';
import { LIVE_REFRESH_MS } from '../../lib/query-client';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { MovementCard } from '../history/movement-parts';
import { useRetryListing } from '../products/api';
import { InsightsCard } from './InsightsCard';
import { SalesCard } from './SalesCard';

export function DashboardPage() {
  const dashboard = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<DashboardSummary>('/api/dashboard'),
    // Diambil ulang berkala seperti halaman stok lain, supaya pesanan yang
    // masuk langsung terlihat di angka dan grafik.
    refetchInterval: LIVE_REFRESH_MS,
  });

  // Aktivitas yang baru masuk disorot, sama dengan Riwayat Stok.
  const flashRows = useMemo(
    () => dashboard.data?.recentMovements.map((m) => [m.id, ''] as const),
    [dashboard.data],
  );
  const flashKeys = useFlashOnChange(flashRows);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading font-semibold">Dasbor</h1>
        <p className="max-w-[60ch] text-small text-ink-500">
          Penjualan dan stok semua toko, diperbarui otomatis.
        </p>
      </header>

      {dashboard.isPending ? (
        <div className="flex flex-col gap-5">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : dashboard.isError ? (
        <LoadError error={dashboard.error} onRetry={() => dashboard.refetch()} />
      ) : (
        <>
          {dashboard.data.failedListings.length > 0 && (
            <FailedAlert listings={dashboard.data.failedListings} />
          )}
          <KpiStrip summary={dashboard.data} />
          <SalesCard summary={dashboard.data} />
          <InsightsCard summary={dashboard.data} />
          <RecentActivity summary={dashboard.data} flashKeys={flashKeys} />
        </>
      )}
    </div>
  );
}

function compareOrders(today: number, yesterday: number): string {
  const diff = today - yesterday;
  if (diff === 0) return 'sama seperti kemarin';
  return `${diff > 0 ? '+' : '−'}${formatNumber(Math.abs(diff))} dari kemarin`;
}

// Garis pemisah antar angka, sengaja tidak menyentuh tepi kartu. Di HP
// angka tersusun 2 kolom, jadi ada garis tegak dan datar; di layar lebar
// 4 kolom, hanya garis tegak.
const vertical = 'before:absolute before:inset-y-4 before:left-0 before:w-px before:bg-line';
const horizontal = 'after:absolute after:inset-x-4 after:top-0 after:h-px after:bg-line';
const kpiDividers = [
  '',
  vertical,
  cx(
    horizontal,
    'md:after:hidden',
    'md:before:absolute md:before:inset-y-4 md:before:left-0 md:before:w-px md:before:bg-line',
  ),
  cx(vertical, horizontal, 'md:after:hidden'),
];

function KpiStrip({ summary }: { summary: DashboardSummary }) {
  const failed = summary.failedListings.length;
  const items: { label: string; value: number; hint: string; level?: StockLevel }[] = [
    {
      label: 'Pesanan hari ini',
      value: summary.ordersToday,
      hint: compareOrders(summary.ordersToday, summary.ordersYesterday),
    },
    {
      label: 'Unit terjual',
      value: summary.unitsSold,
      hint: `${summary.periodDays} hari terakhir`,
    },
    {
      label: 'Perlu restok',
      value: summary.lowStockCount,
      hint: 'produk menipis atau habis',
      level: summary.lowStockCount > 0 ? 'low' : 'normal',
    },
    {
      label: 'Gagal sinkron',
      value: failed,
      hint: failed > 0 ? 'perlu dicoba lagi' : 'semua toko aman',
      level: failed > 0 ? 'out' : 'normal',
    },
  ];

  return (
    <section
      aria-label="Ringkasan"
      className="grid grid-cols-2 rounded-xl border border-line bg-paper shadow-card md:grid-cols-4"
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className={cx('relative flex flex-col gap-1 p-4 md:px-5', kpiDividers[i])}
        >
          <h2 className="text-small text-ink-600">{item.label}</h2>
          <StockNumber value={item.value} level={item.level} className="text-stat" />
          <p className="text-caption text-ink-500">{item.hint}</p>
        </div>
      ))}
    </section>
  );
}

function RecentActivity({
  summary,
  flashKeys,
}: {
  summary: DashboardSummary;
  flashKeys: ReadonlySet<string>;
}) {
  return (
    <section
      aria-labelledby="activity-title"
      className="rounded-xl border border-line bg-paper shadow-card"
    >
      <div className="flex items-center justify-between gap-3 p-4 md:px-5">
        <h2 id="activity-title" className="text-title font-semibold">
          Aktivitas stok terbaru
        </h2>
        <Link
          to="/riwayat"
          className="inline-flex shrink-0 items-center gap-1 text-small font-medium whitespace-nowrap text-green-700 hover:underline"
        >
          Lihat semua
          <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      <div aria-hidden className="mx-4 h-px bg-line md:mx-5" />
      {summary.recentMovements.length === 0 ? (
        <p className="p-4 text-small text-ink-500 md:px-5">
          Belum ada perubahan stok. Stok masuk, stok keluar, dan pesanan dari marketplace akan
          muncul di sini.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line px-4 md:px-5">
          {summary.recentMovements.map((m) => (
            <li key={m.id} className={cx('py-3', flashKeys.has(m.id) && 'animate-row-flash')}>
              <MovementCard movement={m} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Listing yang gagal diperbarui ditaruh paling atas dengan warna bahaya,
// karena berisiko oversell dan hanya bisa diselesaikan penjual.
function FailedAlert({ listings }: { listings: FailedListing[] }) {
  return (
    <section
      aria-labelledby="failed-title"
      className="rounded-xl border border-danger/30 bg-danger-soft"
    >
      <div className="flex flex-col gap-1 p-4 md:px-5">
        <h2
          id="failed-title"
          className="flex items-center gap-2 text-title font-semibold text-danger"
        >
          <CircleX size={20} aria-hidden className="shrink-0" />
          {listings.length} listing belum menerima stok terbaru
        </h2>
        <p className="text-small text-ink-600">
          Pembeli bisa memesan barang yang sebenarnya sudah berkurang.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-danger/20 px-4 md:px-5">
        {listings.map((listing) => (
          <FailedRow key={listing.id} listing={listing} />
        ))}
      </ul>
    </section>
  );
}

function FailedRow({ listing }: { listing: FailedListing }) {
  const retry = useRetryListing();
  const showToast = useToast();
  const marketplace = MARKETPLACE_LABELS[listing.marketplace];

  async function handleRetry() {
    try {
      const result = await retry.mutateAsync(listing.id);
      if (result.syncStatus === 'synced') {
        showToast('success', `Stok ${listing.productName} di ${marketplace} diperbarui.`);
      } else {
        showToast('error', result.lastError ?? `Stok masih belum terkirim ke ${marketplace}.`);
      }
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal mencoba lagi.');
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <Link to={`/produk/${listing.productId}`} className="text-body font-medium hover:underline">
          {listing.productName}
        </Link>
        <p className="text-caption text-ink-600">
          {marketplace} · {formatWhen(listing.updatedAt)}
          {listing.lastError && ` · ${listing.lastError}`}
        </p>
      </div>
      <Button
        size="sm"
        variant="dark"
        icon={RotateCw}
        loading={retry.isPending}
        aria-label={`Coba lagi kirim stok ${listing.productName} ke ${marketplace}`}
        onClick={handleRetry}
      >
        Coba lagi
      </Button>
    </li>
  );
}
