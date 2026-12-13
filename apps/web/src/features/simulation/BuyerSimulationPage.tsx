import { type Connection, MARKETPLACE_LABELS, type ShopItem } from '@uist/shared';
import { ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { LoadError } from '../../components/LoadError';
import { Logo } from '../../components/Logo';
import { Skeleton } from '../../components/Skeleton';
import { StockNumber } from '../../components/StockNumber';
import { useToast } from '../../components/Toast';
import { cx } from '../../lib/cx';
import { formatNumber } from '../../lib/format';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { useShopItems, useSimulateOrder } from '../marketplace/api';
import { itemKey, itemLabel } from '../marketplace/item-label';
import { useConnections } from '../products/api';
import { ProductThumb } from '../products/parts';

type PlacedOrder = {
  orderRef: string;
  shop: string;
  item: string;
  quantity: number;
  // false kalau barangnya belum tertaut ke produk UIST.
  synced: boolean;
  at: Date;
};

const timeFormat = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/*
 * Halaman Simulasi pembeli, khusus untuk demo. Halaman ini berperan sebagai
 * sisi pembeli di marketplace: memesan barang di toko yang terhubung ke
 * akun ini. Marketplace simulasi mengurangi stok tokonya, lalu mengirim
 * webhook ke UIST, persis seperti marketplace asli.
 *
 * Dibuka di jendela terpisah lewat alamat /simulasi, tanpa tautan di dalam
 * app, supaya layar UIST tetap bersih: penjual tidak pernah memesan
 * barangnya sendiri dari dalam app.
 */
export function BuyerSimulationPage() {
  const connections = useConnections();
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const connected = connections.data ?? [];

  return (
    <div className="min-h-dvh">
      <header className="flex h-16 items-center justify-between gap-4 border-b border-line bg-paper px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-small text-ink-500">Simulasi pembeli</span>
        </div>
        <Link
          to="/produk"
          className="inline-flex items-center gap-1 text-small font-medium text-green-700 hover:underline"
        >
          Buka UIST
          <ArrowUpRight size={14} aria-hidden />
        </Link>
      </header>

      <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-heading font-semibold">Pesan sebagai pembeli</h1>
          <p className="max-w-[65ch] text-small text-ink-500">
            Pesanan dari halaman ini masuk ke toko yang terhubung ke akun ini, lalu UIST menyamakan
            stok di toko lain. Buka UIST di jendela sebelah untuk melihat perubahannya.
          </p>
        </div>

        {connections.isPending ? (
          <Skeleton className="h-72 w-full" />
        ) : connections.isError ? (
          <LoadError error={connections.error} onRetry={() => connections.refetch()} />
        ) : connected.length === 0 ? (
          <div className="rounded-lg border border-line bg-paper p-6 text-small text-ink-600">
            Belum ada toko yang terhubung.{' '}
            <Link to="/marketplace" className="font-medium text-green-700 underline">
              Hubungkan toko di Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {connected.map((c) => (
              <ShopColumn
                key={c.id}
                connection={c}
                onOrdered={(order) => setOrders((list) => [order, ...list].slice(0, 6))}
              />
            ))}
          </div>
        )}

        {orders.length > 0 && <RecentOrders orders={orders} />}
      </main>
    </div>
  );
}

function ShopColumn({
  connection,
  onOrdered,
}: {
  connection: Connection;
  onOrdered: (order: PlacedOrder) => void;
}) {
  const items = useShopItems(connection.id);
  const shop = MARKETPLACE_LABELS[connection.marketplace];
  const flashRows = useMemo(
    () => items.data?.map((i) => [itemKey(i), String(i.stock)] as const),
    [items.data],
  );
  const flashKeys = useFlashOnChange(flashRows);

  return (
    <section aria-label={shop} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-title font-semibold">{shop}</h2>
        <span className="truncate text-small text-ink-500">{connection.shopName}</span>
      </div>
      {items.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : items.isError ? (
        <LoadError error={items.error} onRetry={() => items.refetch()} />
      ) : (
        <ul className="overflow-hidden rounded-lg border border-line bg-paper">
          {items.data.map((item) => (
            <ItemRow
              key={itemKey(item)}
              item={item}
              connection={connection}
              flash={flashKeys.has(itemKey(item))}
              onOrdered={onOrdered}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ItemRow({
  item,
  connection,
  flash,
  onOrdered,
}: {
  item: ShopItem;
  connection: Connection;
  flash: boolean;
  onOrdered: (order: PlacedOrder) => void;
}) {
  const order = useSimulateOrder();
  const showToast = useToast();
  const [quantity, setQuantity] = useState('1');
  const shop = MARKETPLACE_LABELS[connection.marketplace];
  const qty = Number(quantity);
  const valid = Number.isInteger(qty) && qty >= 1 && qty <= item.stock;

  async function placeOrder() {
    if (!valid) return;
    try {
      const result = await order.mutateAsync({
        marketplace: connection.marketplace,
        externalItemId: item.externalItemId,
        externalVariantId: item.externalVariantId,
        quantity: qty,
      });
      const body = result.webhook.body;
      const synced = 'status' in body && body.status === 'processed' && body.unlinkedItems === 0;
      onOrdered({
        orderRef: result.orderRef,
        shop,
        item: itemLabel(item),
        quantity: qty,
        synced,
        at: new Date(),
      });
      showToast(
        'success',
        synced
          ? `Pesanan ${result.orderRef} masuk di ${shop}.`
          : `Pesanan ${result.orderRef} masuk di ${shop}, tetapi barangnya belum tertaut ke produk UIST.`,
      );
      setQuantity('1');
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Pesanan gagal dibuat.');
    }
  }

  return (
    <li
      className={cx(
        'flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0',
        flash && 'animate-row-flash',
      )}
    >
      <ProductThumb name={item.name} image={item.imageUrl} size="sm" />
      {/* Lebar minimal: di layar sempit, kolom jumlah dan tombol turun ke
          baris bawah daripada menjepit nama barang. */}
      <div className="min-w-36 flex-1">
        <p className="text-small font-medium">{itemLabel(item)}</p>
        <p className="text-caption text-ink-500">
          Stok <StockNumber value={item.stock} className="text-caption" />
          {item.linkedProductId ? '' : ' · belum tertaut ke UIST'}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <label className="sr-only" htmlFor={`qty-${itemKey(item)}-${connection.id}`}>
          Jumlah {itemLabel(item)}
        </label>
        <input
          id={`qty-${itemKey(item)}-${connection.id}`}
          type="number"
          inputMode="numeric"
          min={1}
          max={item.stock}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') placeOrder();
          }}
          disabled={item.stock <= 0}
          className="h-9 w-14 rounded-sm border border-line-strong bg-paper px-2 text-center font-num text-small tabular-nums focus:border-green-700 focus:ring-3 focus:ring-green-700/15 focus:outline-none disabled:bg-mist-50"
        />
        <Button
          size="sm"
          variant="dark"
          loading={order.isPending}
          disabled={!valid}
          onClick={placeOrder}
          title={item.stock <= 0 ? 'Stok di toko habis' : undefined}
        >
          Pesan
        </Button>
      </div>
    </li>
  );
}

function RecentOrders({ orders }: { orders: PlacedOrder[] }) {
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-3">
      <h2 id="recent-title" className="text-title font-semibold">
        Pesanan terakhir
      </h2>
      <ul className="overflow-hidden rounded-lg border border-line bg-paper">
        {orders.map((o) => (
          <li
            key={o.orderRef}
            className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 text-small last:border-b-0"
          >
            <span className="min-w-0">
              <span className="block font-medium">
                {formatNumber(o.quantity)} × {o.item}
              </span>
              <span className="block text-caption text-ink-500">
                {o.shop} · {o.orderRef} · {timeFormat.format(o.at)}
              </span>
            </span>
            <span
              className={cx('shrink-0 text-caption', o.synced ? 'text-success' : 'text-warning')}
            >
              {o.synced ? 'Diteruskan ke UIST' : 'Belum tertaut'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
