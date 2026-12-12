import { productCreateSchema, productUpdateSchema } from '@uist/shared';
import { type FormEvent, useState } from 'react';
import { SelectField, TextField } from '../../components/Field';
import type { SampleCategory, SampleProduct } from './sample-products';

export type ProductFormValues = {
  sku: string;
  name: string;
  categoryId: string | null;
  lowStockThreshold: number;
  // Hanya diisi saat menambah produk. Stok produk lama diubah lewat
  // Stok Masuk dan Stok Keluar supaya tercatat di riwayat.
  initialStock: number;
};

type FieldErrors = Partial<Record<keyof ProductFormValues, string>>;

type ProductFormProps = {
  formId: string;
  product: SampleProduct | null;
  categories: SampleCategory[];
  onSubmit: (values: ProductFormValues) => void;
};

// Mengambil pesan pertama untuk setiap field dari daftar error Zod.
function collectErrors(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = String(issue.path[0]) as keyof ProductFormValues;
    errors[field] ??= issue.message;
  }
  return errors;
}

// Mengubah teks dari input angka menjadi number. Teks kosong menjadi NaN,
// dan Zod membalasnya dengan pesan "harus berupa angka".
function toNumber(raw: FormDataEntryValue | null): number {
  const text = typeof raw === 'string' ? raw.trim() : '';
  return text === '' ? Number.NaN : Number(text);
}

/*
 * Form tambah dan ubah produk. Validasinya memakai skema Zod yang sama
 * dengan backend (packages/shared), jadi aturan dan pesan errornya pasti
 * sama dengan yang akan dibalas API di Fase 7.
 *
 * Form ini "uncontrolled": nilai dibaca dari elemen input saat dikirim,
 * bukan disimpan di state setiap kali diketik. Lebih sedikit kode untuk
 * form sederhana.
 */
export function ProductForm({ formId, product, categories, onSubmit }: ProductFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const isNew = product === null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const categoryRaw = data.get('categoryId');
    const input = {
      sku: data.get('sku'),
      name: data.get('name'),
      categoryId: typeof categoryRaw === 'string' && categoryRaw !== '' ? categoryRaw : null,
      lowStockThreshold: toNumber(data.get('lowStockThreshold')),
      ...(isNew && { initialStock: toNumber(data.get('initialStock')) }),
    };

    // Skema tambah punya stok awal, skema ubah tidak. Keduanya dicek
    // terpisah supaya TypeScript tahu bentuk data masing-masing.
    if (isNew) {
      const result = productCreateSchema.safeParse(input);
      if (!result.success) return setErrors(collectErrors(result.error.issues));
      setErrors({});
      onSubmit(result.data);
    } else {
      const result = productUpdateSchema.required().safeParse(input);
      if (!result.success) return setErrors(collectErrors(result.error.issues));
      setErrors({});
      onSubmit({ ...result.data, initialStock: 0 });
    }
  }

  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit}
      // Pesan error sebuah field hilang begitu field itu diubah lagi.
      onInput={(event) => {
        const { name } = event.target as HTMLInputElement;
        if (name in errors) {
          setErrors(({ [name as keyof ProductFormValues]: _removed, ...rest }) => rest);
        }
      }}
      className="flex flex-col gap-6"
    >
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-small font-semibold text-ink-600">Info produk</legend>
        <TextField
          label="Nama produk"
          name="name"
          defaultValue={product?.name}
          placeholder="Contoh: Kaos Polos Hitam M"
          error={errors.name}
          autoFocus
        />
        <TextField
          label="SKU"
          name="sku"
          defaultValue={product?.sku}
          placeholder="Contoh: KAOS-HTM-M"
          hint="Kode unik produk. Disarankan sama dengan SKU di marketplace."
          error={errors.sku}
          autoCapitalize="characters"
          spellCheck={false}
        />
        <SelectField
          label="Kategori"
          name="categoryId"
          defaultValue={product?.categoryId ?? ''}
          error={errors.categoryId}
        >
          <option value="">Tanpa kategori</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-small font-semibold text-ink-600">Stok</legend>
        <div className="grid grid-cols-2 gap-3">
          {isNew && (
            <TextField
              label="Stok awal"
              name="initialStock"
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={0}
              error={errors.initialStock}
              className="font-num tabular-nums"
            />
          )}
          <TextField
            label="Batas stok menipis"
            name="lowStockThreshold"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={product?.lowStockThreshold ?? 10}
            error={errors.lowStockThreshold}
            className="font-num tabular-nums"
          />
        </div>
        {!isNew && (
          <p className="text-small text-ink-500">
            Stok tidak diubah di sini. Pakai Stok Masuk atau Stok Keluar di detail produk supaya
            perubahannya tercatat di Riwayat Stok.
          </p>
        )}
      </fieldset>
    </form>
  );
}
