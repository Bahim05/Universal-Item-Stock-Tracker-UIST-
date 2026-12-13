import {
  type Connection,
  MARKETPLACE_LABELS,
  type ProductListItem,
  type ShopItem,
} from '@uist/shared';
import { Link2, ShoppingBag, Sparkles, Store, Unplug } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadError } from '../../components/LoadError';
import { type Column, ResponsiveTable } from '../../components/ResponsiveTable';
import { Skeleton } from '../../components/Skeleton';
import { StockNumber } from '../../components/StockNumber';
import { useToast } from '../../components/Toast';
import { cx } from '../../lib/cx';
import { formatDateTime } from '../../lib/format';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { useConnections, useProducts } from '../products/api';
import { ProductThumb } from '../products/parts';
import { ActionError } from './ActionError';
import { useAuthorizeShop, useDisconnectShop, useShopItems } from './api';
import { itemKey, itemLabel } from './item-label';
import { LinkSheet } from './LinkSheet';

// Marketplace yang dilayani simulator di prototype.
const SHOPS = ['shopee', 'tokopedia'] as const;
type SimShop = (typeof SHOPS)[number];

export function MarketplacePage() {
  const connections = useConnections();
  const [params, setParams] = useSearchParams();
  const authorize = useAuthorizeShop();
  const navigate = useNavigate();

  const connected = connections.data ?? [];
  const byMarketplace = new Map(connected.map((c) => [c.marketplace, c]));
  // Toko yang daftar barangnya ditampilkan: dari alamat (?toko=shopee),
  // kalau tidak ada pakai toko pertama yang terhubung.
  const requested = params.get('toko');
  const active = connected.find((c) => c.marketplace === requested) ?? connected[0] ?? undefined;

  async function handleConnect(marketplace: SimShop) {
    try {
      const { url } = await authorize.mutateAsync(marketplace);
      // Halaman izin simulator ada di app ini. Adapter marketplace asli
      // nanti mengarah ke situs marketplace, dan alamat itu dibuka penuh.
      const target = new URL(url);
      if (target.origin === window.location.origin) navigate(target.pathname);
      else window.location.assign(url);
    } catch {
      // Pesan error ditampilkan di halaman lewat authorize.error.
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading font-semibold">Marketplace</h1>
        <p className="max-w-[65ch] text-small text-ink-500">
          Hubungkan toko, lalu tautkan barangnya ke produk UIST. Setelah tertaut, stok di toko
          selalu disamakan dengan stok UIST.
        </p>
      </header>

      {authorize.isError && <ActionError error={authorize.error} />}

      {connections.isError ? (
        <LoadError error={connections.error} onRetry={() => connections.refetch()} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {SHOPS.map((marketplace) =>
            connections.isPending ? (
              <Skeleton key={marketplace} className="h-40" />
            ) : (
              <ShopCard
                key={marketplace}
                marketplace={marketplace}
                connection={byMarketplace.get(marketplace)}
                connecting={authorize.isPending && authorize.variables === marketplace}
                onConnect={() => handleConnect(marketplace)}
                onShowItems={() => setParams({ toko: marketplace })}
                selected={active?.marketplace === marketplace}
              />
            ),
          )}
        </div>
      )}

      {active && (
        <ShopItemsSection
          connection={active}
          connections={connected}
          onSelect={(marketplace) => setParams({ toko: marketplace }, { replace: true })}
        />
      )}
    </div>
  );
}

type ShopCardProps = {
  marketplace: SimShop;
  connection: Connection | undefined;
  connecting: boolean;
  selected: boolean;
  onConnect: () => void;
  onShowItems: () => void;
};

// Kartu toko, pola Linear Integrations: ikon, nama, keterangan, lalu aksi.
function ShopCard({
  marketplace,
  connection,
  connecting,
  selected,
  onConnect,
  onShowItems,
}: ShopCardProps) {
  const [confirm, setConfirm] = useState(false);
  const disconnect = useDisconnectShop();
  const showToast = useToast();
  const name = MARKETPLACE_LABELS[marketplace];

  async function handleDisconnect() {
    if (!connection) return;
    try {
      await disconnect.mutateAsync(connection.id);
      showToast('success', `${name} diputuskan.`);
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal memutuskan toko.');
    } finally {
      setConfirm(false);
    }
  }

  return (
    <section
      aria-label={name}
      className={cx(
        'flex flex-col gap-5 rounded-xl border bg-paper p-5 shadow-card transition-colors duration-150',
        selected ? 'border-green-700' : 'border-line',
      )}
    >
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-green-100 text-green-700">
          <Store size={20} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-title font-semibold">{name}</h2>
          <p className="text-small text-ink-500">
            {connection
              ? `${connection.shopName} · terhubung ${formatDateTime(connection.connectedAt)}`
              : 'Belum terhubung'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {connection ? (
          <>
            <Button size="sm" variant="dark" icon={ShoppingBag} onClick={onShowItems}>
              Lihat barang
            </Button>
            <Button size="sm" variant="ghost" icon={Unplug} onClick={() => setConfirm(true)}>
              Putuskan
            </Button>
          </>
        ) : (
          <Button size="sm" icon={Link2} loading={connecting} onClick={onConnect}>
            Hubungkan {name}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirm}
        title={`Putuskan ${name}?`}
        confirmLabel="Putuskan toko"
        danger
        loading={disconnect.isPending}
        onConfirm={handleDisconnect}
        onCancel={() => setConfirm(false)}
      >
        Semua produk yang tertaut ke {name} dilepas dan stoknya tidak disamakan lagi. Riwayat stok
        tetap ada. Toko bisa dihubungkan lagi kapan saja.
      </ConfirmDialog>
    </section>
  );
}

type SectionProps = {
  connection: Connection;
  connections: Connection[];
  onSelect: (marketplace: string) => void;
};

function ShopItemsSection({ connection, connections, onSelect }: SectionProps) {
  const items = useShopItems(connection.id);
  const products = useProducts();
  const [linkItem, setLinkItem] = useState<ShopItem | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const productById = useMemo(
    () => new Map((products.data ?? []).map((p) => [p.id, p])),
    [products.data],
  );
  const linkedProductIds = useMemo(
    () =>
      new Set((items.data ?? []).flatMap((i) => (i.linkedProductId ? [i.linkedProductId] : []))),
    [items.data],
  );
  const shop = MARKETPLACE_LABELS[connection.marketplace];

  function openLink(item: ShopItem) {
    setLinkItem(item);
    setFormKey((n) => n + 1);
    setLinkOpen(true);
  }

  // Barang yang stoknya baru berubah (misalnya karena pesanan masuk atau
  // stok UIST didorong ke toko) disorot sebentar.
  const flashRows = useMemo(
    () => items.data?.map((i) => [itemKey(i), `${i.stock}|${i.linkedProductId ?? ''}`] as const),
    [items.data],
  );
  const flashKeys = useFlashOnChange(flashRows, connection.id);

  const columns: Column<ShopItem>[] = [
    {
      key: 'item',
      header: 'Barang di toko',
      cell: (i) => (
        <span className="group flex items-center gap-3">
          <ProductThumb name={i.name} image={i.imageUrl} />
          <span className="min-w-0">
            <span className="block text-body font-medium">{itemLabel(i)}</span>
            <span className="block text-caption text-ink-500">SKU {i.sku ?? 'kosong'}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Produk UIST',
      cell: (i) => <LinkStatus item={i} productById={productById} />,
    },
    {
      key: 'stock',
      header: `Stok di ${shop}`,
      align: 'right',
      cell: (i) => <StockNumber value={i.stock} className="text-title" deltaSide="left" />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      cell: (i) => <ItemActions item={i} shop={shop} onLink={() => openLink(i)} />,
    },
  ];

  return (
    <section aria-labelledby="items-title">
      {items.isPending ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : items.isError ? (
        <LoadError error={items.error} onRetry={() => items.refetch()} />
      ) : (
        <ResponsiveTable
          rows={items.data}
          columns={columns}
          getKey={itemKey}
          caption={`Barang di ${shop}`}
          flashKeys={flashKeys}
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="items-title" className="text-title font-semibold">
                  Barang di {shop}
                </h2>
                <p className="text-small text-ink-500">{connection.shopName}</p>
              </div>
              {connections.length > 1 && (
                // Tombol segmen untuk berpindah toko (pola PhoneDashboard(1)).
                <div
                  role="tablist"
                  aria-label="Pilih toko"
                  className="flex gap-1 rounded-full bg-mist-50 p-1"
                >
                  {connections.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="tab"
                      aria-selected={c.id === connection.id}
                      onClick={() => onSelect(c.marketplace)}
                      className={cx(
                        'h-9 rounded-full px-4 text-small font-medium transition-colors duration-150',
                        c.id === connection.id
                          ? 'bg-green-900 text-white'
                          : 'text-ink-600 hover:text-ink-900',
                      )}
                    >
                      {MARKETPLACE_LABELS[c.marketplace]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          }
          renderCard={(i) => (
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <ProductThumb name={i.name} image={i.imageUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium">{itemLabel(i)}</p>
                  <p className="text-caption text-ink-500">SKU {i.sku ?? 'kosong'}</p>
                </div>
                <div className="shrink-0 text-right">
                  <StockNumber value={i.stock} className="text-title" deltaSide="left" />
                  <p className="text-caption whitespace-nowrap text-ink-500">di {shop}</p>
                </div>
              </div>
              <LinkStatus item={i} productById={productById} />
              <ItemActions item={i} shop={shop} onLink={() => openLink(i)} />
            </div>
          )}
          empty={<p className="p-6 text-small text-ink-500">Toko ini belum punya barang.</p>}
        />
      )}

      {/* key baru setiap kali dibuka: panel mulai dari keadaan bersih,
          tanpa sisa pilihan sebelumnya. */}
      <LinkSheet
        key={`link-${formKey}`}
        open={linkOpen}
        formKey={formKey}
        connection={connection}
        item={linkItem}
        products={products.data ?? []}
        linkedProductIds={linkedProductIds}
        onClose={() => setLinkOpen(false)}
      />
    </section>
  );
}

function LinkStatus({
  item,
  productById,
}: {
  item: ShopItem;
  productById: Map<string, ProductListItem>;
}) {
  const linked = item.linkedProductId ? productById.get(item.linkedProductId) : undefined;
  if (linked) {
    return (
      <Link
        to={`/produk/${linked.id}`}
        className="text-small font-medium text-success hover:underline"
      >
        Tertaut ke {linked.name}
      </Link>
    );
  }
  const suggested = item.suggestedProductId ? productById.get(item.suggestedProductId) : undefined;
  if (suggested) {
    return (
      <span className="inline-flex items-center gap-1.5 text-small text-pending">
        <Sparkles size={14} aria-hidden />
        Saran: {suggested.name}
      </span>
    );
  }
  return <span className="text-small text-ink-500">Belum tertaut</span>;
}

// Pesanan tidak dibuat dari sini: penjual tidak memesan barangnya sendiri.
// Untuk demo, pesanan dibuat dari halaman Simulasi pembeli (/simulasi).
// Barang dengan saran SKU memakai tombol utama, karena tautannya sudah jelas.
function ItemActions({ item, shop, onLink }: { item: ShopItem; shop: string; onLink: () => void }) {
  if (item.linkedProductId) return null;
  return (
    <div className="flex justify-end">
      <Button
        size="sm"
        variant={item.suggestedProductId ? 'primary' : 'outline'}
        icon={Link2}
        aria-label={`Tautkan ${itemLabel(item)} di ${shop}`}
        onClick={onLink}
      >
        Tautkan
      </Button>
    </div>
  );
}
