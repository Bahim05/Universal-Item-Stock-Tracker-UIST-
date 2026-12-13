import {
  type Connection,
  MARKETPLACE_LABELS,
  type ProductListing,
  STOCK_MOVEMENT_LABELS,
  type StockMovement,
} from '@uist/shared';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  Link2,
  Pencil,
  RotateCw,
  Store,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button, IconButton } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadError } from '../../components/LoadError';
import { Skeleton } from '../../components/Skeleton';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { useToast } from '../../components/Toast';
import { cx } from '../../lib/cx';
import { formatDelta, formatNumber, formatWhen } from '../../lib/format';
import { movementSource } from '../history/movement-source';
import {
  useCategories,
  useConnections,
  useDeleteProduct,
  useProduct,
  useProductListings,
  useProductMovements,
  useRetryListing,
  useUnlinkListing,
} from './api';
import { ProductSheet } from './ProductSheet';
import { ProductThumb } from './parts';
import { type StockDirection, StockSheet } from './StockSheet';

export function ProductDetailPage() {
  const { id = '' } = useParams();
  const product = useProduct(id);

  if (product.isPending) return <DetailSkeleton />;
  if (product.isError) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <LoadError error={product.error} onRetry={() => product.refetch()} />
      </div>
    );
  }
  return <ProductDetail productId={id} />;
}

// Kalimat singkat apakah angka ini sudah sampai ke semua toko.
function shopSummary(listings: ProductListing[] | undefined): string {
  if (!listings) return '';
  if (listings.length === 0) return 'Belum tertaut ke toko.';
  const names = (list: ProductListing[]) =>
    list.map((l) => MARKETPLACE_LABELS[l.marketplace]).join(' dan ');
  const failed = listings.filter((l) => l.syncStatus !== 'synced');
  return failed.length > 0
    ? `Belum terkirim ke ${names(failed)}.`
    : `Sama dengan stok di ${names(listings)}.`;
}

function BackLink() {
  return (
    <Link
      to="/produk"
      className="inline-flex w-fit items-center gap-1.5 text-small font-medium text-ink-600 hover:text-ink-900"
    >
      <ArrowLeft size={16} aria-hidden />
      Produk
    </Link>
  );
}

function ProductDetail({ productId }: { productId: string }) {
  const navigate = useNavigate();
  const showToast = useToast();
  const product = useProduct(productId);
  const listings = useProductListings(productId);
  const movements = useProductMovements(productId);
  const categories = useCategories();
  const connections = useConnections();
  const deleteProduct = useDeleteProduct(productId);

  const [editOpen, setEditOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [direction, setDirection] = useState<StockDirection>('in');
  const [formKey, setFormKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const data = product.data;
  if (!data) return null;

  const category = categories.data?.find((c) => c.id === data.categoryId)?.name;
  const linkedShops = listings.data?.length ?? 0;
  const level = stockLevel(data.stockOnHand, data.lowStockThreshold);

  function openStock(next: StockDirection) {
    setDirection(next);
    setFormKey((n) => n + 1);
    setStockOpen(true);
  }

  async function handleDelete() {
    try {
      await deleteProduct.mutateAsync();
      showToast('success', `${data?.name} dihapus.`);
      navigate('/produk', { replace: true });
    } catch (error) {
      setConfirmDelete(false);
      showToast('error', error instanceof Error ? error.message : 'Gagal menghapus produk.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink />

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <ProductThumb name={data.name} category={category} image={data.imagePath} size="lg" />
          <div className="min-w-0">
            <h1 className="text-heading font-semibold">{data.name}</h1>
            <p className="text-small text-ink-500">
              {data.sku} · {category ?? 'Tanpa kategori'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={Pencil}
            onClick={() => {
              setFormKey((n) => n + 1);
              setEditOpen(true);
            }}
          >
            Ubah
          </Button>
          <IconButton icon={Trash2} label="Hapus produk" onClick={() => setConfirmDelete(true)} />
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section
          aria-labelledby="stock-title"
          className="flex flex-col gap-4 rounded-xl border border-line bg-paper p-5 shadow-card"
        >
          <h2 id="stock-title" className="text-small font-medium text-ink-600">
            Stok saat ini
          </h2>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <StockNumber
              value={data.stockOnHand}
              level={level}
              className="text-[4.5rem] leading-none"
            />
            {level !== 'normal' && (
              <span
                className={cx(
                  'text-body font-medium',
                  level === 'out' ? 'text-danger' : 'text-warning',
                )}
              >
                {data.stockOnHand < 0 ? 'Minus (oversell)' : level === 'out' ? 'Habis' : 'Menipis'}
              </span>
            )}
          </div>
          <p className="text-small text-ink-500">
            {shopSummary(listings.data)} Menipis kalau {formatNumber(data.lowStockThreshold)} atau
            kurang.
          </p>
          <div className="mt-1 grid gap-3 sm:grid-cols-2">
            <Button icon={ArrowDownToLine} onClick={() => openStock('in')}>
              Stok masuk
            </Button>
            <Button variant="outline" icon={ArrowUpFromLine} onClick={() => openStock('out')}>
              Stok keluar
            </Button>
          </div>
        </section>

        <ListingsSection listings={listings} onLink={() => navigate('/marketplace')} />
      </div>

      <MovementsSection movements={movements} connections={connections.data ?? []} />

      <ProductSheet
        open={editOpen}
        product={data}
        formKey={formKey}
        onClose={() => setEditOpen(false)}
      />
      <StockSheet
        key={formKey}
        open={stockOpen}
        product={data}
        direction={direction}
        formKey={formKey}
        linkedShops={linkedShops}
        onClose={() => setStockOpen(false)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Hapus produk ini?"
        confirmLabel="Hapus produk"
        danger
        loading={deleteProduct.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        <strong className="font-medium text-ink-900">{data.name}</strong> beserta riwayat stoknya
        akan dihapus, dan tautannya ke toko dilepas. Barang di marketplace tidak ikut terhapus.
        Tindakan ini tidak bisa dibatalkan.
      </ConfirmDialog>
    </div>
  );
}

type ListingsQuery = ReturnType<typeof useProductListings>;

function ListingsSection({ listings, onLink }: { listings: ListingsQuery; onLink: () => void }) {
  const [unlinking, setUnlinking] = useState<ProductListing | null>(null);
  const unlink = useUnlinkListing();
  const showToast = useToast();

  async function handleUnlink() {
    if (!unlinking) return;
    try {
      await unlink.mutateAsync(unlinking.id);
      showToast('success', `Tautan ke ${unlinking.shopName} dilepas.`);
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal melepas tautan.');
    } finally {
      setUnlinking(null);
    }
  }

  return (
    <section
      aria-labelledby="listings-title"
      className="flex flex-col gap-4 rounded-xl border border-line bg-paper p-5 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="listings-title" className="text-title font-semibold">
          Toko tertaut
        </h2>
        <Button variant="ghost" size="sm" icon={Link2} onClick={onLink}>
          Tautkan ke marketplace
        </Button>
      </div>

      {listings.isPending ? (
        <Skeleton className="h-14 w-full" />
      ) : listings.isError ? (
        <LoadError error={listings.error} onRetry={() => listings.refetch()} />
      ) : listings.data.length === 0 ? (
        <p className="text-small text-ink-500">
          Belum tertaut ke toko mana pun. Stok produk ini hanya tercatat di UIST.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {listings.data.map((listing) => (
            <ListingRow key={listing.id} listing={listing} onUnlink={() => setUnlinking(listing)} />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={unlinking !== null}
        title="Lepas tautan toko?"
        confirmLabel="Lepas tautan"
        danger
        loading={unlink.isPending}
        onConfirm={handleUnlink}
        onCancel={() => setUnlinking(null)}
      >
        Stok di {unlinking?.shopName} tidak akan disamakan lagi dengan UIST. Barangnya tetap ada di
        marketplace, dan bisa ditautkan lagi kapan saja.
      </ConfirmDialog>
    </section>
  );
}

function ListingRow({ listing, onUnlink }: { listing: ProductListing; onUnlink: () => void }) {
  const retry = useRetryListing();
  const showToast = useToast();

  async function handleRetry() {
    try {
      const result = await retry.mutateAsync(listing.id);
      if (result.syncStatus === 'synced') {
        showToast('success', `Stok ${listing.shopName} berhasil diperbarui.`);
      } else {
        showToast('error', result.lastError ?? 'Masih gagal. Coba lagi nanti.');
      }
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal mencoba lagi.');
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
          <Store size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-body font-medium">{MARKETPLACE_LABELS[listing.marketplace]}</p>
          <p className="truncate text-caption text-ink-500">{listing.shopName}</p>
          {listing.syncStatus === 'failed' && listing.lastError && (
            <p className="text-caption text-danger">{listing.lastError}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SyncStatusLabel status={listing.syncStatus} />
        {listing.syncStatus === 'failed' && (
          <Button
            size="sm"
            variant="dark"
            icon={RotateCw}
            loading={retry.isPending}
            aria-label={`Coba lagi kirim stok ke ${MARKETPLACE_LABELS[listing.marketplace]}`}
            onClick={handleRetry}
          >
            Coba lagi
          </Button>
        )}
        <IconButton
          icon={Unlink}
          label={`Lepas tautan ${MARKETPLACE_LABELS[listing.marketplace]}`}
          onClick={onUnlink}
        />
      </div>
    </li>
  );
}

type MovementsQuery = ReturnType<typeof useProductMovements>;

function MovementsSection({
  movements,
  connections,
}: {
  movements: MovementsQuery;
  connections: Connection[];
}) {
  const marketplaceOf = useMemo(
    () => new Map(connections.map((c) => [c.id, MARKETPLACE_LABELS[c.marketplace]])),
    [connections],
  );

  return (
    <section
      aria-labelledby="movements-title"
      className="rounded-xl border border-line bg-paper shadow-card"
    >
      <div className="flex items-baseline justify-between gap-3 p-4 md:px-5">
        <h2 id="movements-title" className="text-title font-semibold">
          Riwayat stok
        </h2>
        <Link to="/riwayat" className="text-small font-medium text-green-700 underline">
          Semua riwayat
        </Link>
      </div>
      <div aria-hidden className="mx-4 h-px bg-line md:mx-5" />
      {movements.isPending ? (
        <Skeleton className="m-4 h-40" />
      ) : movements.isError ? (
        <div className="p-4">
          <LoadError error={movements.error} onRetry={() => movements.refetch()} />
        </div>
      ) : movements.data.length === 0 ? (
        <p className="p-4 text-small text-ink-500 md:px-5">
          Belum ada perubahan stok dalam batas riwayat paket kamu.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line px-4 md:px-5">
          {movements.data.map((m) => (
            <MovementRow
              key={m.id}
              movement={m}
              source={movementSource(
                m.reason,
                m.connectionId ? (marketplaceOf.get(m.connectionId) ?? null) : null,
              )}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function MovementRow({ movement, source }: { movement: StockMovement; source: string }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-small font-medium">
          {STOCK_MOVEMENT_LABELS[movement.reason]}
          <span className="font-normal text-ink-500"> · {source}</span>
        </p>
        <p className="truncate text-caption text-ink-500">
          {formatWhen(movement.createdAt)}
          {movement.reference && ` · ${movement.reference}`}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span
          className={cx(
            'font-num text-body font-semibold tabular-nums',
            movement.delta > 0 ? 'text-success' : 'text-ink-900',
          )}
        >
          {formatDelta(movement.delta)}
        </span>
        <span className="font-num text-caption text-ink-500 tabular-nums">
          sisa {formatNumber(movement.balanceAfter)}
        </span>
      </div>
    </li>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-4 w-20" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-14" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}
