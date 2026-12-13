import {
  type Category,
  categoryInputSchema,
  type Product,
  productCreateSchema,
  productUpdateSchema,
} from '@uist/shared';
import { type FormEvent, useState } from 'react';
import { Alert } from '../../components/Alert';
import { SelectField, TextField } from '../../components/Field';
import { type FieldErrors, fieldErrors, withoutField } from '../../lib/form';
import { type PhotoChange, PhotoField } from './PhotoField';

export type ProductFormValues = {
  sku: string;
  name: string;
  categoryId: string | null;
  // Diisi kalau penjual mengetik kategori baru. Kategori dibuat dulu,
  // lalu id-nya dipakai untuk produk.
  newCategoryName: string | null;
  lowStockThreshold: number;
  // Hanya dipakai saat menambah produk. Stok produk lama diubah lewat
  // Stok Masuk dan Stok Keluar supaya tercatat di riwayat.
  initialStock: number;
  photo: PhotoChange;
};

type ProductFormProps = {
  formId: string;
  product: Product | null;
  categories: Category[];
  // Pesan error dari server, misalnya SKU sudah dipakai.
  serverError: string | null;
  onSubmit: (values: ProductFormValues) => void;
};

// Nilai khusus di pilihan kategori untuk "ketik kategori baru".
const NEW_CATEGORY = '__baru__';

// Mengubah teks dari input angka menjadi number. Teks kosong menjadi NaN,
// dan Zod membalasnya dengan pesan "harus berupa angka".
function toNumber(raw: FormDataEntryValue | null): number {
  const text = typeof raw === 'string' ? raw.trim() : '';
  return text === '' ? Number.NaN : Number(text);
}

/*
 * Form tambah dan ubah produk. Validasinya memakai skema Zod yang sama
 * dengan backend (packages/shared), jadi aturan dan pesan errornya sama
 * dengan yang dibalas API.
 *
 * Form ini "uncontrolled": nilai dibaca dari elemen input saat dikirim,
 * bukan disimpan di state setiap kali diketik. Hanya pilihan kategori yang
 * disimpan di state, karena menentukan apakah kolom kategori baru tampil.
 */
export function ProductForm({
  formId,
  product,
  categories,
  serverError,
  onSubmit,
}: ProductFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [categoryChoice, setCategoryChoice] = useState(product?.categoryId ?? '');
  const [photo, setPhoto] = useState<PhotoChange>({ kind: 'keep' });
  const isNew = product === null;
  const wantsNewCategory = categoryChoice === NEW_CATEGORY;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = {
      sku: data.get('sku'),
      name: data.get('name'),
      categoryId: wantsNewCategory || categoryChoice === '' ? null : categoryChoice,
      lowStockThreshold: toNumber(data.get('lowStockThreshold')),
      ...(isNew && { initialStock: toNumber(data.get('initialStock')) }),
    };

    let newCategoryName: string | null = null;
    const nextErrors: FieldErrors = {};
    if (wantsNewCategory) {
      const category = categoryInputSchema.safeParse({ name: data.get('newCategoryName') });
      if (category.success) newCategoryName = category.data.name;
      else nextErrors.newCategoryName = category.error.issues[0]?.message ?? '';
    }

    // Skema tambah punya stok awal, skema ubah tidak. Keduanya dicek
    // terpisah supaya TypeScript tahu bentuk data masing-masing.
    if (isNew) {
      const result = productCreateSchema.safeParse(input);
      if (!result.success || (newCategoryName === null && wantsNewCategory)) {
        setErrors({ ...(result.success ? {} : fieldErrors(result.error.issues)), ...nextErrors });
        return;
      }
      setErrors({});
      onSubmit({ ...result.data, newCategoryName, photo });
    } else {
      const result = productUpdateSchema.required().safeParse(input);
      if (!result.success || (newCategoryName === null && wantsNewCategory)) {
        setErrors({ ...(result.success ? {} : fieldErrors(result.error.issues)), ...nextErrors });
        return;
      }
      setErrors({});
      onSubmit({ ...result.data, newCategoryName, initialStock: 0, photo });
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
        setErrors((current) => withoutField(current, name));
      }}
      className="flex flex-col gap-6"
    >
      {serverError && <Alert tone="error">{serverError}</Alert>}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-small font-semibold text-ink-600">Foto produk</legend>
        <PhotoField current={product?.imagePath ?? null} change={photo} onChange={setPhoto} />
      </fieldset>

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
          hint="Kode unik produk. Samakan dengan SKU di marketplace supaya muncul saran tautan."
          error={errors.sku}
          autoCapitalize="characters"
          spellCheck={false}
        />
        <SelectField
          label="Kategori"
          name="categoryChoice"
          value={categoryChoice}
          onChange={(e) => setCategoryChoice(e.target.value)}
          error={errors.categoryId}
        >
          <option value="">Tanpa kategori</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
          <option value={NEW_CATEGORY}>+ Kategori baru…</option>
        </SelectField>
        {wantsNewCategory && (
          <TextField
            label="Nama kategori baru"
            name="newCategoryName"
            placeholder="Contoh: Aksesoris"
            error={errors.newCategoryName}
            autoFocus
          />
        )}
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
