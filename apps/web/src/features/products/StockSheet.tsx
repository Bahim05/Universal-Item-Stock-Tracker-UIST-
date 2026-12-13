import { type Product, stockAdjustmentSchema } from '@uist/shared';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { TextField } from '../../components/Field';
import { Sheet } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import { cx } from '../../lib/cx';
import { type FieldErrors, fieldErrors, withoutField } from '../../lib/form';
import { formatNumber } from '../../lib/format';
import { useAdjustStock } from './api';

export type StockDirection = 'in' | 'out';

type StockSheetProps = {
  open: boolean;
  product: Product;
  direction: StockDirection;
  formKey: number;
  // Jumlah toko tertaut, untuk pesan "dikirim ke 2 toko".
  linkedShops: number;
  onClose: () => void;
};

/*
 * Stok Masuk dan Stok Keluar. Setiap perubahan tercatat di Riwayat Stok,
 * lalu stok baru langsung dikirim ke semua toko yang tertaut.
 */
export function StockSheet({
  open,
  product,
  direction: initialDirection,
  formKey,
  linkedShops,
  onClose,
}: StockSheetProps) {
  const formId = useId();
  const showToast = useToast();
  const adjust = useAdjustStock(product.id);
  const [direction, setDirection] = useState(initialDirection);
  const [quantity, setQuantity] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // Setiap kali panel dibuka, arah dan pesan error kembali ke awal.
  useEffect(() => {
    if (!formKey) return;
    setDirection(initialDirection);
    setQuantity('');
    setErrors({});
    setServerError(null);
  }, [formKey, initialDirection]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const raw = String(data.get('quantity') ?? '').trim();
    const parsed = stockAdjustmentSchema.safeParse({
      type: direction,
      quantity: raw === '' ? Number.NaN : Number(raw),
      note: String(data.get('note') ?? ''),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setServerError(null);
    try {
      const movement = await adjust.mutateAsync(parsed.data);
      const label = direction === 'in' ? 'Stok masuk' : 'Stok keluar';
      const shops = linkedShops > 0 ? `, dikirim ke ${linkedShops} toko` : '';
      showToast(
        'success',
        `${label} ${formatNumber(parsed.data.quantity)}. Stok sekarang ${formatNumber(movement.balanceAfter)}${shops}.`,
      );
      onClose();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Gagal menyimpan. Coba lagi.');
    }
  }

  // Pratinjau stok sesudah perubahan, supaya salah ketik terlihat sebelum
  // disimpan.
  const amount = Number(quantity);
  const preview =
    quantity.trim() !== '' && Number.isInteger(amount) && amount > 0
      ? product.stockOnHand + (direction === 'in' ? amount : -amount)
      : null;

  const options: { value: StockDirection; label: string; icon: typeof ArrowDownToLine }[] = [
    { value: 'in', label: 'Stok masuk', icon: ArrowDownToLine },
    { value: 'out', label: 'Stok keluar', icon: ArrowUpFromLine },
  ];

  return (
    <Sheet
      open={open}
      onClose={() => !adjust.isPending && onClose()}
      title={direction === 'in' ? 'Stok masuk' : 'Stok keluar'}
      description={`${product.name} · stok sekarang ${formatNumber(product.stockOnHand)}`}
      footer={
        <>
          <Button
            variant="outline"
            className="flex-1 md:flex-none"
            disabled={adjust.isPending}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button type="submit" form={formId} loading={adjust.isPending} className="flex-1">
            Simpan
          </Button>
        </>
      }
    >
      <form
        key={formKey}
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        onInput={(e) => setErrors((c) => withoutField(c, (e.target as HTMLInputElement).name))}
        className="flex flex-col gap-5"
      >
        {serverError && <Alert tone="error">{serverError}</Alert>}
        {/* Tombol segmen: pilihan arah perubahan stok. */}
        <fieldset className="grid grid-cols-2 gap-1 rounded-full bg-mist-50 p-1">
          <legend className="sr-only">Jenis perubahan</legend>
          {options.map((option) => {
            const active = direction === option.value;
            return (
              <label
                key={option.value}
                className={cx(
                  'flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full text-small font-medium transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-green-700',
                  active ? 'bg-green-900 text-white' : 'text-ink-600 hover:text-ink-900',
                )}
              >
                <input
                  type="radio"
                  name="type"
                  value={option.value}
                  checked={active}
                  onChange={() => setDirection(option.value)}
                  className="sr-only"
                />
                <option.icon size={16} aria-hidden />
                {option.label}
              </label>
            );
          })}
        </fieldset>
        <TextField
          label="Jumlah"
          name="quantity"
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="Contoh: 5"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          error={errors.quantity}
          className="font-num text-title tabular-nums"
          autoFocus
        />
        <p aria-live="polite" className="text-body empty:hidden">
          {preview !== null && (
            <span className="flex items-baseline gap-2 rounded-lg bg-mist-50 px-4 py-3">
              Stok
              <span className="font-num text-ink-500 tabular-nums">
                {formatNumber(product.stockOnHand)}
              </span>
              <span aria-hidden>→</span>
              <span className="sr-only">menjadi</span>
              <span
                className={cx(
                  'font-num text-heading font-semibold tabular-nums',
                  preview < 0 && 'text-danger',
                )}
              >
                {formatNumber(preview)}
              </span>
              {preview < 0 && <span className="text-small text-danger">minus</span>}
            </span>
          )}
        </p>
        <TextField
          label="Catatan (opsional)"
          name="note"
          placeholder={direction === 'in' ? 'Contoh: Restok dari supplier' : 'Contoh: Barang rusak'}
          error={errors.note}
        />
        <p className="text-small text-ink-500">
          {linkedShops > 0
            ? `Stok baru langsung dikirim ke ${linkedShops} toko yang tertaut.`
            : 'Produk ini belum tertaut ke toko, jadi perubahan hanya tercatat di UIST.'}
        </p>
      </form>
    </Sheet>
  );
}
