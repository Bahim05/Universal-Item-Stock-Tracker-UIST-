import type { Connection, ProductListItem, ShopItem } from '@uist/shared';
import { MARKETPLACE_LABELS } from '@uist/shared';
import { TriangleAlert } from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { Button } from '../../components/Button';
import { SelectField } from '../../components/Field';
import { Sheet } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import { formatNumber } from '../../lib/format';
import { ActionError } from './ActionError';
import { useLinkListing } from './api';
import { itemLabel } from './item-label';

type LinkSheetProps = {
  open: boolean;
  formKey: number;
  connection: Connection;
  item: ShopItem | null;
  products: ProductListItem[];
  // Produk yang sudah punya listing di toko ini. Satu produk paling banyak
  // satu listing per toko, jadi produk itu tidak ditawarkan lagi.
  linkedProductIds: ReadonlySet<string>;
  onClose: () => void;
};

/*
 * Menautkan barang toko ke produk UIST. Sebelum menautkan, penjual diberi
 * tahu bahwa stok barang di marketplace akan langsung diganti stok UIST
 * (aturan dari docs/06).
 */
export function LinkSheet({
  open,
  formKey,
  connection,
  item,
  products,
  linkedProductIds,
  onClose,
}: LinkSheetProps) {
  const formId = useId();
  const showToast = useToast();
  const link = useLinkListing();
  const [productId, setProductId] = useState('');

  // Setiap kali dibuka untuk barang lain, pilihan mulai dari saran SKU.
  useEffect(() => {
    if (!formKey) return;
    setProductId(item?.suggestedProductId ?? '');
    link.reset();
  }, [formKey, item, link.reset]);

  // Produk yang baru saja dipilih tetap ada di pilihan walaupun setelah
  // tertaut ia masuk linkedProductIds, supaya isi panel tidak berubah
  // selama animasi tutup.
  const choices = products.filter((p) => !linkedProductIds.has(p.id) || p.id === productId);
  const chosen = products.find((p) => p.id === productId);
  const shop = MARKETPLACE_LABELS[connection.marketplace];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item || !chosen) return;
    try {
      const listing = await link.mutateAsync({
        productId: chosen.id,
        connectionId: connection.id,
        externalItemId: item.externalItemId,
        externalVariantId: item.externalVariantId,
      });
      if (listing.syncStatus === 'synced') {
        showToast(
          'success',
          `Tertaut ke ${chosen.name}. Stok di ${shop} sekarang ${formatNumber(listing.lastPushedStock ?? chosen.stockOnHand)}.`,
        );
      } else {
        showToast(
          'error',
          `Tertaut, tapi stok gagal dikirim ke ${shop}. Coba lagi dari detail produk.`,
        );
      }
      onClose();
    } catch {
      // Pesan error ditampilkan di dalam panel lewat link.error.
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => !link.isPending && onClose()}
      title="Tautkan ke produk"
      description={item ? `${itemLabel(item)} · ${shop}` : undefined}
      footer={
        <>
          <Button
            variant="outline"
            className="flex-1 md:flex-none"
            disabled={link.isPending}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={link.isPending}
            disabled={!chosen}
            className="flex-1"
          >
            Tautkan
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-5">
        {link.isError && <ActionError error={link.error} />}
        <SelectField
          label="Produk UIST"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          hint={
            item?.suggestedProductId
              ? 'Dipilih otomatis karena SKU-nya sama. Ganti kalau keliru.'
              : 'Pilih produk yang sama dengan barang ini.'
          }
        >
          <option value="">Pilih produk…</option>
          {choices.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </SelectField>

        {item && chosen && (
          // Peringatan wajib sebelum menautkan (docs/06): stok marketplace
          // langsung diganti stok UIST.
          <div className="flex items-start gap-3 rounded-md bg-warning-soft px-4 py-3 text-small">
            <TriangleAlert size={18} aria-hidden className="mt-px shrink-0 text-warning" />
            <p className="text-ink-900">
              Stok barang ini di {shop} akan langsung diganti dari{' '}
              <strong className="font-num font-semibold tabular-nums">
                {formatNumber(item.stock)}
              </strong>{' '}
              menjadi{' '}
              <strong className="font-num font-semibold tabular-nums">
                {formatNumber(Math.max(chosen.stockOnHand, 0))}
              </strong>
              , sesuai stok UIST. Setelah itu setiap perubahan stok ikut dikirim ke {shop}.
            </p>
          </div>
        )}
      </form>
    </Sheet>
  );
}
