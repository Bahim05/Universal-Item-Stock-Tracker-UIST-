import { useQuery } from '@tanstack/react-query';
import { type DashboardSummary, type FailedListing, MARKETPLACE_LABELS } from '@uist/shared';
import { ArrowRight, CircleCheck, CircleX, Package, RotateCw, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { LoadError } from '../../components/LoadError';
import { Skeleton } from '../../components/Skeleton';
import { StatCard } from '../../components/StatCard';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { cx } from '../../lib/cx';
import { formatWhen } from '../../lib/format';
import { LIVE_REFRESH_MS } from '../../lib/query-client';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { MovementCard } from '../history/movement-parts';
import { useRetryListing } from '../products/api';

export function DashboardPage() {
  const dashboard = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<DashboardSummary>('/api/dashboard'),
    // Diambil ulang berkala seperti halaman stok lain, supaya pesanan yang
    // masuk langsung terlihat di aktivitas terbaru.
    refetchInterval: LIVE_REFRESH_MS,
  });

  // Aktivitas yang baru masuk disorot limau, sama dengan Riwayat Stok.
  const flashRows = useMemo(
    () => dashboard.data?.recentMovements.map((m) => [m.id, ''] as const),
    [dashboard.data],
  );
  const flashKeys = useFlashOnChange(flashRows);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading font-semibold">Dasbor</h1>
        <p className="max-w-[60ch] text-small text-ink-500">
          Ringkasan stok dan sinkronisasi semua toko.
        </p>
      </header>

      {dashboard.isPending ? (
        <div className="flex flex-col gap-6">
          <Skeleton className="h-28 w-full md:h-36" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : dashboard.isError ? (
        <LoadError error={dashboard.error} onRetry={() => dashboard.refetch()} />
      ) : (
        <>
          <Stats summary={dashboard.data} />
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <RecentActivity summary={dashboard.data} flashKeys={flashKeys} />
            <FailedListings listings={dashboard.data.failedListings} />
          </div>
        </>
      )}
    </div>
  );
}

function Stats({ summary }: { summary: DashboardSummary }) {
  const failed = summary.failedListings.length;
  return (
    <div className="grid grid-cols-3 gap-2 md:gap-4">
      <StatCard
        label="Total produk"
        value={summary.totalProducts}
        hint="Semua produk dengan stok induk"
        icon={Package}
        // Kartu gelap untuk angka yang paling perlu dilihat: listing gagal
        // kalau ada, selain itu total produk.
        highlight={failed === 0}
      />
      <StatCard
        label="Stok menipis"
        value={summary.lowStockCount}
        hint="Termasuk yang habis atau minus"
        icon={TriangleAlert}
        level={summary.lowStockCount > 0 ? 'low' : 'normal'}
      />
      <StatCard
        label="Gagal sinkron"
        value={failed}
        hint="Listing yang stoknya belum terkirim"
        icon={CircleX}
        highlight={failed > 0}
      />
    </div>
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
      className="flex flex-col gap-4 rounded-lg border border-line bg-paper p-5 shadow-card"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="activity-title" className="text-title font-semibold">
          Aktivitas stok terbaru
        </h2>
        <Link
          to="/riwayat"
          className="inline-flex items-center gap-1 text-small font-medium text-green-700 hover:underline"
        >
          Lihat semua
          <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      {summary.recentMovements.length === 0 ? (
        <p className="text-small text-ink-500">
          Belum ada perubahan stok. Stok masuk, stok keluar, dan pesanan dari marketplace akan
          muncul di sini.
        </p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {summary.recentMovements.map((m) => (
            <li
              key={m.id}
              className={cx('rounded-md px-2 py-2.5', flashKeys.has(m.id) && 'animate-row-flash')}
            >
              <MovementCard movement={m} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FailedListings({ listings }: { listings: FailedListing[] }) {
  return (
    <section
      aria-labelledby="failed-title"
      className="flex flex-col gap-4 rounded-lg border border-line bg-paper p-5 shadow-card"
    >
      <h2 id="failed-title" className="text-title font-semibold">
        Gagal sinkron
      </h2>
      {listings.length === 0 ? (
        <p className="flex items-start gap-2 text-small text-ink-600">
          <CircleCheck size={18} aria-hidden className="mt-px shrink-0 text-success" />
          Semua toko tertaut sudah menerima stok terbaru.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {listings.map((listing) => (
            <FailedListingRow key={listing.id} listing={listing} />
          ))}
        </ul>
      )}
    </section>
  );
}

function FailedListingRow({ listing }: { listing: FailedListing }) {
  const retry = useRetryListing();
  const showToast = useToast();

  async function handleRetry() {
    try {
      const result = await retry.mutateAsync(listing.id);
      if (result.syncStatus === 'synced') {
        showToast('success', `Stok ${listing.productName} di ${listing.shopName} diperbarui.`);
      } else {
        showToast('error', result.lastError ?? 'Masih gagal. Coba lagi nanti.');
      }
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal mencoba lagi.');
    }
  }

  return (
    // Kolom ini sempit di desktop, jadi tombol ditaruh di bawah teks supaya
    // nama produk tidak terpotong.
    <li className="flex flex-col items-start gap-2 py-3 first:pt-0 last:pb-0">
      <Link to={`/produk/${listing.productId}`} className="group min-w-0 max-w-full">
        <span className="block text-body font-medium group-hover:underline">
          {listing.productName}
        </span>
        <span className="block text-caption text-ink-500">
          {MARKETPLACE_LABELS[listing.marketplace]} · {listing.shopName} ·{' '}
          {formatWhen(listing.updatedAt)}
        </span>
      </Link>
      {listing.lastError && <p className="text-caption text-danger">{listing.lastError}</p>}
      <Button
        size="sm"
        variant="dark"
        icon={RotateCw}
        loading={retry.isPending}
        onClick={handleRetry}
      >
        Coba lagi
      </Button>
    </li>
  );
}
