import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  type BillingSummary,
  MARKETPLACE_LABELS,
  type MovementListQuery,
  STOCK_MOVEMENT_LABELS,
  STOCK_MOVEMENT_REASONS,
  type StockMovementReason,
  type StockMovementRow,
} from '@uist/shared';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  type LucideIcon,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { SelectField, TextField } from '../../components/Field';
import { LoadError } from '../../components/LoadError';
import { type Column, ResponsiveTable } from '../../components/ResponsiveTable';
import { Skeleton } from '../../components/Skeleton';
import { api } from '../../lib/api';
import { cx } from '../../lib/cx';
import { formatDelta, formatNumber, formatWhen } from '../../lib/format';
import { useProducts } from '../products/api';
import { movementSource } from './movement-source';

// Riwayat diambil ulang berkala, supaya pesanan yang masuk dari toko
// terlihat tanpa memuat ulang halaman (misalnya saat demo di dua jendela).
const REFRESH_MS = 10_000;
const ROW_FLASH_MS = 1000;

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

const reasonIcon: Record<StockMovementReason, LucideIcon> = {
  manual_in: ArrowDownToLine,
  manual_out: ArrowUpFromLine,
  marketplace_order: ShoppingBag,
  order_cancelled: RotateCcw,
  adjustment: SlidersHorizontal,
};

const sourceOf = (m: StockMovementRow) =>
  movementSource(m.reason, m.marketplace ? MARKETPLACE_LABELS[m.marketplace] : null);

export function HistoryPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const products = useProducts();
  const billing = useQuery({
    queryKey: ['billing'],
    queryFn: () => api<BillingSummary>('/api/billing'),
  });
  const movements = useQuery({
    queryKey: ['movements', filters],
    queryFn: () => api<StockMovementRow[]>(`/api/movements${toQuery(filters)}`),
    refetchInterval: REFRESH_MS,
    // Saat filter berganti, daftar lama tetap tampil sampai yang baru datang.
    placeholderData: keepPreviousData,
  });

  // Baris yang belum pernah terlihat sebelumnya diberi sorotan limau
  // (docs/07). Pemuatan pertama dan pergantian filter tidak disorot.
  const seen = useRef<Set<string> | null>(null);
  const lastFilters = useRef(filters);
  const [flashKeys, setFlashKeys] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const rows = movements.data;
    if (!rows || movements.isPlaceholderData) return;
    const ids = rows.map((m) => m.id);
    const filtersChanged = lastFilters.current !== filters;
    lastFilters.current = filters;
    if (seen.current && !filtersChanged) {
      const fresh = ids.filter((id) => !seen.current?.has(id));
      if (fresh.length > 0) {
        setFlashKeys(new Set(fresh));
        window.setTimeout(() => setFlashKeys(new Set()), ROW_FLASH_MS);
      }
    }
    seen.current = new Set(ids);
  }, [movements.data, movements.isPlaceholderData, filters]);

  const historyDays = billing.data?.plan.historyDays;
  const hasFilter = Object.values(filters).some(Boolean);
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const columns: Column<StockMovementRow>[] = [
    {
      key: 'when',
      header: 'Waktu',
      cell: (m) => (
        <span className="whitespace-nowrap text-ink-600">{formatWhen(m.createdAt)}</span>
      ),
    },
    {
      key: 'product',
      header: 'Produk',
      cell: (m) => (
        <Link to={`/produk/${m.productId}`} className="group block min-w-0">
          <span className="block truncate font-medium text-ink-900 group-hover:underline">
            {m.productName}
          </span>
          <span className="block text-caption text-ink-500">{m.productSku}</span>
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
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-ivory-50 px-4 py-3 text-small text-ink-600 ring-1 ring-line">
          <History size={16} aria-hidden className="text-ink-500" />
          Paket {billing.data?.plan.name} menampilkan riwayat {historyDays} hari terakhir. Data
          lebih lama tetap tersimpan.
          <Link to="/paket" className="font-medium text-green-700 underline">
            Lihat paket
          </Link>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        <SelectField
          label="Produk"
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
        <SelectField
          label="Jenis perubahan"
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
        <TextField
          label="Dari tanggal"
          type="date"
          value={filters.from}
          max={filters.to || undefined}
          onChange={(e) => set('from', e.target.value)}
        />
        <TextField
          label="Sampai tanggal"
          type="date"
          value={filters.to}
          min={filters.from || undefined}
          onChange={(e) => set('to', e.target.value)}
        />
        <Button
          variant="ghost"
          disabled={!hasFilter}
          onClick={() => setFilters(emptyFilters)}
          className="sm:col-span-2 lg:col-span-1"
        >
          Hapus filter
        </Button>
      </div>

      {movements.isPending ? (
        <Skeleton className="h-72 w-full" />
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
      {movements.data && movements.data.length >= 200 && (
        <p className="text-small text-ink-500">
          Menampilkan 200 perubahan terbaru. Pakai filter untuk melihat yang lebih lama.
        </p>
      )}
    </div>
  );
}

function ReasonLabel({ movement }: { movement: StockMovementRow }) {
  const Icon = reasonIcon[movement.reason];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Icon size={16} aria-hidden className="shrink-0 text-ink-500" />
      <span>
        {STOCK_MOVEMENT_LABELS[movement.reason]}
        <span className="text-ink-500"> · {sourceOf(movement)}</span>
      </span>
    </span>
  );
}

// Penambahan stok hijau, pengurangan tetap gelap: pengurangan bukan
// kesalahan, hanya arah perubahan (pola PhoneTransactionHistory.jpg).
function Delta({ value }: { value: number }) {
  return (
    <span
      className={cx(
        'font-num text-body font-semibold tabular-nums',
        value > 0 ? 'text-success' : 'text-ink-900',
      )}
    >
      {formatDelta(value)}
    </span>
  );
}

// Versi HP: satu kartu per perubahan, pola PhoneTransactionHistory.jpg.
function MovementCard({ movement }: { movement: StockMovementRow }) {
  const Icon = reasonIcon[movement.reason];
  return (
    <Link to={`/produk/${movement.productId}`} className="flex items-center gap-3">
      <span
        className={cx(
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          movement.delta > 0 ? 'bg-success-soft text-success' : 'bg-ivory-50 text-ink-600',
        )}
      >
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium">{movement.productName}</span>
        <span className="block truncate text-caption text-ink-500">
          {STOCK_MOVEMENT_LABELS[movement.reason]} · {sourceOf(movement)} ·{' '}
          {formatWhen(movement.createdAt)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <Delta value={movement.delta} />
        <span className="font-num text-caption text-ink-500 tabular-nums">
          sisa {formatNumber(movement.balanceAfter)}
        </span>
      </span>
    </Link>
  );
}
