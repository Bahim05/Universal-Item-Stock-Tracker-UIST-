import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  type BillingSummary,
  type MovementListQuery,
  STOCK_MOVEMENT_LABELS,
  STOCK_MOVEMENT_REASONS,
  type StockMovementReason,
  type StockMovementRow,
} from '@uist/shared';
import { History, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { DateField, SelectField } from '../../components/Field';
import { LoadError } from '../../components/LoadError';
import { type Column, ResponsiveTable } from '../../components/ResponsiveTable';
import { Skeleton } from '../../components/Skeleton';
import { api } from '../../lib/api';
import { cx } from '../../lib/cx';
import { formatNumber, formatWhen } from '../../lib/format';
import { LIVE_REFRESH_MS } from '../../lib/query-client';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { useProducts } from '../products/api';
import { ProductThumb } from '../products/parts';
import { Delta, MovementCard, ReasonLabel } from './movement-parts';

type Filters = { productId: string; reason: '' | StockMovementReason; from: string; to: string };
const emptyFilters: Filters = { productId: '', reason: '', from: '', to: '' };

function toQuery(filters: Filters): string {
  const query: MovementListQuery = {};
  if (filters.productId) query.productId = filters.productId;
  if (filters.reason) query.reason = filters.reason;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  const params = new URLSearchParams(query as Record<string, string>).toString();
  return params ? `?${params}` : '';
}

export function HistoryPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const products = useProducts();
  const billing = useQuery({
    queryKey: ['billing'],
    queryFn: () => api<BillingSummary>('/api/billing'),
  });
  const movements = useQuery({
    queryKey: ['movements', filters],
    queryFn: () => api<StockMovementRow[]>(`/api/movements${toQuery(filters)}`),
    // Diambil ulang berkala, supaya pesanan dari toko langsung terlihat.
    refetchInterval: LIVE_REFRESH_MS,
    // Saat filter berganti, daftar lama tetap tampil sampai yang baru datang.
    placeholderData: keepPreviousData,
  });

  // Baris baru diberi sorotan limau (docs/07). Pemuatan pertama dan
  // pergantian filter tidak disorot. Selama daftar lama masih tampil
  // menunggu hasil filter baru, tidak ada yang dibandingkan.
  const flashRows = useMemo(
    () =>
      movements.isPlaceholderData ? undefined : movements.data?.map((m) => [m.id, ''] as const),
    [movements.data, movements.isPlaceholderData],
  );
  const flashKeys = useFlashOnChange(flashRows, JSON.stringify(filters));

  const historyDays = billing.data?.plan.historyDays;
  const hasFilter = Object.values(filters).some(Boolean);
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const activeCount = Object.values(filters).filter(Boolean).length;
  const toolbar = (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        size="sm"
        icon={SlidersHorizontal}
        aria-expanded={filterOpen}
        onClick={() => setFilterOpen((open) => !open)}
        className="self-start md:hidden"
      >
        Filter{activeCount > 0 && ` (${activeCount})`}
      </Button>
      <div
        className={cx(
          'gap-3 md:grid md:grid-cols-2 xl:flex xl:items-center',
          filterOpen ? 'grid' : 'hidden',
        )}
      >
        <div className="xl:min-w-0 xl:flex-[2]">
          <SelectField
            label="Produk"
            hideLabel
            value={filters.productId}
            onChange={(e) => set('productId', e.target.value)}
          >
            <option value="">Semua produk</option>
            {(products.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="xl:min-w-0 xl:flex-[1.3]">
          <SelectField
            label="Jenis perubahan"
            hideLabel
            value={filters.reason}
            onChange={(e) => set('reason', e.target.value as Filters['reason'])}
          >
            <option value="">Semua jenis</option>
            {STOCK_MOVEMENT_REASONS.map((r) => (
              <option key={r} value={r}>
                {STOCK_MOVEMENT_LABELS[r]}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="xl:w-48 xl:shrink-0">
          <DateField
            label="Dari tanggal"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(value) => set('from', value)}
          />
        </div>
        <div className="xl:w-48 xl:shrink-0">
          <DateField
            label="Sampai tanggal"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(value) => set('to', value)}
          />
        </div>
        <Button
          variant="ghost"
          disabled={!hasFilter}
          onClick={() => setFilters(emptyFilters)}
          className="md:col-span-2 xl:col-span-1"
        >
          Hapus filter
        </Button>
      </div>
    </div>
  );

  const columns: Column<StockMovementRow>[] = [
    {
      key: 'when',
      header: 'Waktu',
      cell: (m) => (
        <span className="text-ink-600 xl:whitespace-nowrap">{formatWhen(m.createdAt)}</span>
      ),
    },
    {
      key: 'product',
      header: 'Produk',
      cell: (m) => (
        <Link to={`/produk/${m.productId}`} className="group flex items-center gap-3">
          <ProductThumb name={m.productName} image={m.productImagePath} size="sm" />
          <span className="min-w-0">
            <span className="block font-medium text-ink-900 group-hover:underline">
              {m.productName}
            </span>
            <span className="block text-caption text-ink-500">{m.productSku}</span>
          </span>
        </Link>
      ),
    },
    {
      key: 'reason',
      header: 'Jenis',
      cell: (m) => <ReasonLabel movement={m} />,
    },
    {
      key: 'note',
      header: 'Catatan',
      className: 'hidden xl:table-cell',
      cell: (m) => <span className="text-ink-500">{m.reference ?? '–'}</span>,
    },
    {
      key: 'delta',
      header: 'Perubahan',
      align: 'right',
      cell: (m) => <Delta value={m.delta} />,
    },
    {
      key: 'balance',
      header: 'Stok sesudah',
      align: 'right',
      cell: (m) => (
        <span className="font-num text-body tabular-nums">{formatNumber(m.balanceAfter)}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading font-semibold">Riwayat Stok</h1>
        <p className="max-w-[65ch] text-small text-ink-500">
          Semua perubahan stok dari semua produk, baik yang diubah manual maupun dari pesanan
          marketplace.
        </p>
      </header>

      {historyDays != null && (
        <p className="flex items-start gap-2 rounded-lg border border-line bg-paper px-4 py-3 text-small text-ink-600">
          <History size={16} aria-hidden className="mt-0.5 shrink-0 text-ink-500" />
          <span>
            Paket {billing.data?.plan.name} menampilkan riwayat {historyDays} hari terakhir. Data
            lebih lama tetap tersimpan.{' '}
            <Link to="/paket" className="font-medium text-green-700 underline">
              Lihat paket
            </Link>
          </span>
        </p>
      )}

      {movements.isPending ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : movements.isError ? (
        <LoadError error={movements.error} onRetry={() => movements.refetch()} />
      ) : (
        <div
          className={cx(
            'transition-opacity duration-150',
            movements.isPlaceholderData && 'opacity-60',
          )}
        >
          <ResponsiveTable
            rows={movements.data}
            columns={columns}
            getKey={(m) => m.id}
            caption="Riwayat stok"
            flashKeys={flashKeys}
            toolbar={toolbar}
            footer={
              movements.data.length >= 200
                ? 'Menampilkan 200 perubahan terbaru. Pakai filter untuk melihat yang lebih lama.'
                : undefined
            }
            renderCard={(m) => <MovementCard movement={m} />}
            empty={
              <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
                <h2 className="text-title font-semibold">
                  {hasFilter ? 'Tidak ada perubahan yang cocok' : 'Belum ada perubahan stok'}
                </h2>
                <p className="max-w-sm text-small text-ink-500">
                  {hasFilter
                    ? 'Coba ubah atau hapus filter.'
                    : 'Perubahan stok manual dan pesanan dari marketplace akan muncul di sini.'}
                </p>
              </div>
            }
          />
        </div>
      )}
    </div>
  );
}
