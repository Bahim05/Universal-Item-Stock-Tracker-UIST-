import {
  type Connection,
  MARKETPLACE_LABELS,
  type ProductListItem,
  type ProductListing,
  type ShopItem,
  type SimulatedOrderResult,
  simulateOrderSchema,
} from '@uist/shared';
import { ArrowRight, CircleCheck, ShoppingBag } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { Sheet } from '../../components/Sheet';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { api } from '../../lib/api';
import { type FieldErrors, fieldErrors, withoutField } from '../../lib/form';
import { formatNumber } from '../../lib/format';
import { ActionError } from './ActionError';
import { useSimulateOrder } from './api';
import { itemLabel } from './item-label';

type OrderSheetProps = {
  open: boolean;
  formKey: number;
  connection: Connection;
  item: ShopItem | null;
  // Produk UIST yang tertaut ke barang ini, kalau ada.
  product: ProductListItem | null;
  onClose: () => void;
};

type Outcome = {
  result: SimulatedOrderResult;
  quantity: number;
  // Stok UIST sebelum dan sesudah pesanan. null kalau barang belum tertaut.
  before: number | null;
  after: number | null;
  listings: ProductListing[];
};

// Jeda sebelum angka stok berputar, supaya penonton demo sempat melihat
// angka lama dulu.
const REVEAL_DELAY_MS = 400;

/*
 * Tombol "Simulasikan pesanan" untuk demo: pembeli tiruan memesan barang
 * ini di toko simulator. Simulator mengurangi stok tokonya sendiri lalu
 * mengirim webhook ke UIST, persis seperti marketplace asli. Setelah itu
 * panel menampilkan apa yang terjadi: stok UIST turun dan toko lain ikut
 * diperbarui.
 */
export function OrderSheet({ open, formKey, connection, item, product, onClose }: OrderSheetProps) {
  const formId = useId();
  const order = useSimulateOrder();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [revealed, setRevealed] = useState(false);
  const shop = MARKETPLACE_LABELS[connection.marketplace];

  useEffect(() => {
    if (!formKey) return;
    setErrors({});
    setOutcome(null);
    setRevealed(false);
    order.reset();
  }, [formKey, order.reset]);

  useEffect(() => {
    if (!outcome) return;
    const timer = window.setTimeout(() => setRevealed(true), REVEAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [outcome]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item) return;
    const raw = String(new FormData(event.currentTarget).get('quantity') ?? '').trim();
    const parsed = simulateOrderSchema.safeParse({
      externalItemId: item.externalItemId,
      externalVariantId: item.externalVariantId,
      quantity: raw === '' ? Number.NaN : Number(raw),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    const before = product?.stockOnHand ?? null;
    try {
      const result = await order.mutateAsync({
        marketplace: connection.marketplace,
        ...parsed.data,
      });
      // Data sesudah pesanan diambil langsung supaya angka di panel pasti
      // angka terbaru dari database.
      const [fresh, listings] = product
        ? await Promise.all([
            api<{ stockOnHand: number }>(`/api/products/${product.id}`),
            api<ProductListing[]>(`/api/products/${product.id}/listings`),
          ])
        : [null, []];
      setOutcome({
        result,
        quantity: parsed.data.quantity,
        before,
        after: fresh?.stockOnHand ?? null,
        listings,
      });
    } catch {
      // Pesan error ditampilkan di panel lewat order.error.
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => !order.isPending && onClose()}
      title={outcome ? 'Pesanan masuk' : 'Simulasikan pesanan'}
      description={item ? `${itemLabel(item)} · ${shop}` : undefined}
      footer={
        outcome ? (
          <>
            <Button
              variant="outline"
              className="flex-1 md:flex-none"
              onClick={() => {
                setOutcome(null);
                setRevealed(false);
              }}
            >
              Pesan lagi
            </Button>
            <Button variant="dark" className="flex-1" onClick={onClose}>
              Selesai
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              className="flex-1 md:flex-none"
              disabled={order.isPending}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form={formId}
              icon={ShoppingBag}
              loading={order.isPending}
              className="flex-1"
            >
              Pesan sekarang
            </Button>
          </>
        )
      }
    >
      {outcome ? (
        <OutcomeView
          outcome={outcome}
          revealed={revealed}
          shop={shop}
          connection={connection}
          product={product}
        />
      ) : (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          onInput={(e) => setErrors((c) => withoutField(c, (e.target as HTMLInputElement).name))}
          className="flex flex-col gap-5"
        >
          {order.isError && <ActionError error={order.error} />}
          <p className="text-small text-ink-600">
            Pembeli tiruan memesan barang ini di {shop}. {shop} mengurangi stoknya sendiri, lalu
            memberi tahu UIST lewat webhook, sama seperti marketplace asli.
          </p>
          <div className="grid grid-cols-2 gap-3 rounded-md bg-ivory-50 p-4">
            <div>
              <p className="text-caption text-ink-500">Stok di {shop}</p>
              <p className="font-num text-title font-semibold tabular-nums">
                {formatNumber(item?.stock ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-caption text-ink-500">Produk UIST</p>
              <p className="truncate text-small font-medium">
                {product ? product.name : 'Belum tertaut'}
              </p>
            </div>
          </div>
          <TextField
            label="Jumlah dipesan"
            name="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={item?.stock}
            defaultValue={1}
            error={errors.quantity}
            className="font-num text-title tabular-nums"
            autoFocus
          />
        </form>
      )}
    </Sheet>
  );
}

function OutcomeView({
  outcome,
  revealed,
  shop,
  connection,
  product,
}: {
  outcome: Outcome;
  revealed: boolean;
  shop: string;
  connection: Connection;
  product: ProductListItem | null;
}) {
  const body = outcome.result.webhook.body;
  const processed = 'status' in body && body.status === 'processed';
  const unlinked = processed && body.unlinkedItems > 0;
  const others = outcome.listings.filter((l) => l.connectionId !== connection.id);

  if (!processed) {
    return (
      <Alert tone="error">
        Pesanan {outcome.result.orderRef} terjadi di {shop}, tetapi UIST gagal memprosesnya
        {'error' in body ? `: ${body.error}` : '.'}
      </Alert>
    );
  }

  return (
    <ol className="flex flex-col gap-4">
      <Step title={`${shop} menerima pesanan ${outcome.result.orderRef}`}>
        {formatNumber(outcome.quantity)} barang dipesan. {shop} mengurangi stoknya sendiri dan
        mengirim webhook ke UIST.
      </Step>

      {unlinked || !product || outcome.before === null || outcome.after === null ? (
        <li>
          <Alert tone="error">
            Barang ini belum tertaut ke produk UIST, jadi stok UIST tidak berubah. Tautkan dulu
            supaya pesanan berikutnya ikut disinkronkan.
          </Alert>
        </li>
      ) : (
        <>
          <Step title="Stok UIST dikurangi">
            <span className="mt-2 flex items-center gap-3">
              <span className="font-num text-title text-ink-500 tabular-nums">
                {formatNumber(outcome.before)}
              </span>
              <ArrowRight size={18} aria-hidden className="text-ink-500" />
              <StockNumber
                value={revealed ? outcome.after : outcome.before}
                level={stockLevel(outcome.after, product.lowStockThreshold)}
                className="text-display"
              />
            </span>
            <Link
              to={`/produk/${product.id}`}
              className="text-small font-medium text-green-700 underline"
            >
              {product.name}
            </Link>
          </Step>
          <Step title={others.length > 0 ? 'Toko lain ikut diperbarui' : 'Tidak ada toko lain'}>
            {others.length === 0 ? (
              `Produk ini hanya tertaut ke ${shop}.`
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {others.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between gap-3 rounded-md bg-ivory-50 px-3 py-2"
                  >
                    <span className="text-small font-medium">
                      {MARKETPLACE_LABELS[l.marketplace]}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-num text-small font-semibold tabular-nums">
                        {l.lastPushedStock === null ? '–' : formatNumber(l.lastPushedStock)}
                      </span>
                      <SyncStatusLabel status={l.syncStatus} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Step>
        </>
      )}
    </ol>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <CircleCheck size={20} aria-hidden className="mt-0.5 shrink-0 text-success" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-body font-medium">{title}</p>
        <div className="text-small text-ink-600">{children}</div>
      </div>
    </li>
  );
}
