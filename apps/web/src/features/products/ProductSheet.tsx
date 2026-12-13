import type { Product } from '@uist/shared';
import { useEffect, useId, useState } from 'react';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import {
  useCategories,
  useCreateCategory,
  useCreateProduct,
  useProductImage,
  useUpdateProduct,
} from './api';
import { ProductForm, type ProductFormValues } from './ProductForm';

type ProductSheetProps = {
  open: boolean;
  // null untuk produk baru.
  product: Product | null;
  // Naik setiap kali panel dibuka, supaya isi form lama tidak terbawa.
  formKey: number;
  onClose: () => void;
  onSaved?: (product: Product) => void;
};

/*
 * Panel tambah dan ubah produk, dipakai halaman Produk dan Detail Produk.
 * Kalau penjual mengetik kategori baru, kategori dibuat dulu, lalu
 * produknya disimpan dengan kategori itu.
 */
export function ProductSheet({ open, product, formKey, onClose, onSaved }: ProductSheetProps) {
  const formId = useId();
  const showToast = useToast();
  const categories = useCategories();
  const createCategory = useCreateCategory();
  const createProduct = useCreateProduct();
  // Hook dipanggil dengan id kosong untuk produk baru. Mutasinya hanya
  // dijalankan saat mengubah produk yang sudah ada.
  const updateProduct = useUpdateProduct(product?.id ?? '');
  const productImage = useProductImage();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Pesan error dari pembukaan sebelumnya tidak ikut tampil.
  useEffect(() => {
    if (formKey) setServerError(null);
  }, [formKey]);

  async function handleSubmit(values: ProductFormValues) {
    setServerError(null);
    setSaving(true);
    try {
      let categoryId = values.categoryId;
      if (values.newCategoryName) {
        categoryId = (await createCategory.mutateAsync(values.newCategoryName)).id;
      }
      const saved = product
        ? await updateProduct.mutateAsync({
            sku: values.sku,
            name: values.name,
            categoryId,
            lowStockThreshold: values.lowStockThreshold,
          })
        : await createProduct.mutateAsync({
            sku: values.sku,
            name: values.name,
            categoryId,
            lowStockThreshold: values.lowStockThreshold,
            initialStock: values.initialStock,
          });
      // Foto dikirim setelah produk tersimpan. Kalau foto gagal, produknya
      // tetap tersimpan dan penjual diberi tahu.
      let photoError: string | null = null;
      if (values.photo.kind !== 'keep') {
        try {
          await productImage.mutateAsync({
            productId: saved.id,
            blob: values.photo.kind === 'new' ? values.photo.blob : null,
          });
        } catch (error) {
          photoError = error instanceof Error ? error.message : 'Coba lagi nanti.';
        }
      }
      if (photoError) {
        showToast('error', `Produk tersimpan, tetapi foto gagal disimpan. ${photoError}`);
      } else {
        showToast('success', product ? 'Perubahan produk disimpan.' : `${saved.name} ditambahkan.`);
      }
      onSaved?.(saved);
      onClose();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Gagal menyimpan. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => !saving && onClose()}
      title={product ? 'Ubah produk' : 'Tambah produk'}
      description={
        product
          ? product.sku
          : 'Produk baru belum tertaut ke toko. Tautkan dari halaman Marketplace.'
      }
      footer={
        <>
          <Button
            variant="outline"
            className="flex-1 md:flex-none"
            disabled={saving}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button type="submit" form={formId} loading={saving} className="flex-1">
            {product ? 'Simpan perubahan' : 'Simpan produk'}
          </Button>
        </>
      }
    >
      <ProductForm
        key={formKey}
        formId={formId}
        product={product}
        categories={categories.data ?? []}
        serverError={serverError}
        onSubmit={handleSubmit}
      />
    </Sheet>
  );
}
