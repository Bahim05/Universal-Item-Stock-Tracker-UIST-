import { type Category, categoryInputSchema, type ProductListItem } from '@uist/shared';
import { Pencil, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Button, IconButton } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TextField } from '../../components/Field';
import { Sheet } from '../../components/Sheet';
import { useToast } from '../../components/Toast';
import { formatNumber } from '../../lib/format';
import { useDeleteCategory, useUpdateCategory } from './api';

type CategorySheetProps = {
  open: boolean;
  categories: Category[];
  products: ProductListItem[];
  onClose: () => void;
};

/*
 * Kelola kategori dari filter halaman Produk: ubah nama dan hapus.
 * Kategori baru tetap dibuat dari form produk (docs/08), jadi di sini
 * tidak ada tombol tambah.
 */
export function CategorySheet({ open, categories, products, onClose }: CategorySheetProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const deleteCategory = useDeleteCategory();
  const showToast = useToast();

  const productCount = (categoryId: string) =>
    products.filter((p) => p.categoryId === categoryId).length;

  async function handleDelete() {
    if (!deleting) return;
    try {
      await deleteCategory.mutateAsync(deleting.id);
      showToast('success', `Kategori ${deleting.name} dihapus.`);
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal menghapus kategori.');
    } finally {
      setDeleting(null);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        setEditingId(null);
        onClose();
      }}
      title="Kelola kategori"
      description="Ubah nama atau hapus kategori. Kategori baru dibuat dari form produk."
    >
      {categories.length === 0 ? (
        <p className="text-small text-ink-500">
          Belum ada kategori. Ketik nama kategori baru saat menambah atau mengubah produk.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {categories.map((category) =>
            editingId === category.id ? (
              <li key={category.id} className="py-3 first:pt-0">
                <RenameForm category={category} onDone={() => setEditingId(null)} />
              </li>
            ) : (
              <li
                key={category.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-body font-medium">{category.name}</p>
                  <p className="text-caption text-ink-500">
                    {formatNumber(productCount(category.id))} produk
                  </p>
                </div>
                <div className="flex gap-2">
                  <IconButton
                    icon={Pencil}
                    label={`Ubah nama ${category.name}`}
                    onClick={() => setEditingId(category.id)}
                  />
                  <IconButton
                    icon={Trash2}
                    label={`Hapus ${category.name}`}
                    onClick={() => setDeleting(category)}
                  />
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus kategori ini?"
        confirmLabel="Hapus kategori"
        danger
        loading={deleteCategory.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      >
        Kategori <strong className="font-medium text-ink-900">{deleting?.name}</strong> dihapus.
        {deleting && productCount(deleting.id) > 0
          ? ` ${formatNumber(productCount(deleting.id))} produk di dalamnya tidak ikut terhapus dan menjadi tanpa kategori.`
          : ' Tidak ada produk di kategori ini.'}
      </ConfirmDialog>
    </Sheet>
  );
}

function RenameForm({ category, onDone }: { category: Category; onDone: () => void }) {
  const update = useUpdateCategory();
  const showToast = useToast();
  const [error, setError] = useState<string | undefined>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = categoryInputSchema.safeParse({
      name: new FormData(event.currentTarget).get('name'),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    if (parsed.data.name === category.name) {
      onDone();
      return;
    }
    try {
      await update.mutateAsync({ id: category.id, name: parsed.data.name });
      showToast('success', 'Nama kategori diubah.');
      onDone();
    } catch (err) {
      // Misalnya nama sudah dipakai kategori lain (409).
      setError(err instanceof Error ? err.message : 'Gagal mengubah nama kategori.');
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextField
        label={`Nama baru untuk ${category.name}`}
        hideLabel
        name="name"
        defaultValue={category.name}
        error={error}
        onChange={() => setError(undefined)}
        // Kolom langsung aktif setelah tombol ubah ditekan.
        autoFocus
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={update.isPending}>
          Simpan
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Batal
        </Button>
      </div>
    </form>
  );
}
