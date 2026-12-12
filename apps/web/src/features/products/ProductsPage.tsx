import { MARKETPLACE_LABELS } from '@uist/shared';
import { CircleX, Package, PackageSearch, Pencil, Plus, Search, TriangleAlert } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { Button, IconButton } from '../../components/Button';
import { SelectField, TextField } from '../../components/Field';
import { type Column, ResponsiveTable } from '../../components/ResponsiveTable';
import { Sheet } from '../../components/Sheet';
import { StatCard } from '../../components/StatCard';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { useToast } from '../../components/Toast';
import { ProductForm, type ProductFormValues } from './ProductForm';
import { type SampleProduct, sampleCategories, sampleProducts } from './sample-products';

// Simpan terasa instan kalau tanpa jeda, padahal nanti lewat jaringan.
// Jeda palsu ini memperlihatkan keadaan loading tombol.
const FAKE_SAVE_MS = 600;
const ROW_FLASH_MS = 1000;

// Isi panel disimpan terpisah dari status buka-tutupnya. Saat panel
// menutup, isinya tetap ada sampai animasi keluar selesai.
type PanelTarget = { mode: 'create' } | { mode: 'edit'; product: SampleProduct };

const categoryName = new Map(sampleCategories.map((c) => [c.id, c.name]));

export function ProductsPage({ addRequest }: { addRequest: number }) {
  const showToast = useToast();
  const formId = useId();
  const [products, setProducts] = useState(sampleProducts);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [panel, setPanel] = useState<PanelTarget>({ mode: 'create' });
  const [panelOpen, setPanelOpen] = useState(false);
  // Naik setiap kali panel dibuka, dipakai sebagai key form supaya isi dan
  // pesan error lama tidak terbawa ke pembukaan berikutnya.
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [flashKeys, setFlashKeys] = useState<ReadonlySet<string>>(new Set());

  function openPanel(target: PanelTarget) {
    setPanel(target);
    setFormKey((n) => n + 1);
    setPanelOpen(true);
  }

  // Tombol "Tambah produk" di menu bawah HP ada di AppShell. Setiap
  // tekanannya menaikkan angka addRequest, dan halaman membuka panel.
  // Fungsi setter dari useState tidak pernah berubah, jadi cukup addRequest
  // yang menjadi pemicu.
  useEffect(() => {
    if (addRequest === 0) return;
    setPanel({ mode: 'create' });
    setFormKey((n) => n + 1);
    setPanelOpen(true);
  }, [addRequest]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (categoryFilter === '' || p.categoryId === categoryFilter) &&
        (term === '' || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term)),
    );
  }, [products, search, categoryFilter]);

  const lowCount = products.filter(
    (p) => stockLevel(p.stock, p.lowStockThreshold) !== 'normal',
  ).length;
  const failedCount = products.filter((p) =>
    p.listings.some((l) => l.syncStatus === 'failed'),
  ).length;

  function flash(id: string) {
    setFlashKeys(new Set([id]));
    window.setTimeout(() => setFlashKeys(new Set()), ROW_FLASH_MS);
  }

  function handleSubmit(values: ProductFormValues) {
    const current = panel;
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      if (current.mode === 'create') {
        const product: SampleProduct = {
          id: crypto.randomUUID(),
          sku: values.sku,
          name: values.name,
          categoryId: values.categoryId,
          stock: values.initialStock,
          lowStockThreshold: values.lowStockThreshold,
          listings: [],
        };
        setProducts((list) => [product, ...list]);
        flash(product.id);
        showToast('success', `${product.name} ditambahkan.`);
      } else if (current.mode === 'edit') {
        const { id } = current.product;
        setProducts((list) =>
          list.map((p) =>
            p.id === id
              ? {
                  ...p,
                  sku: values.sku,
                  name: values.name,
                  categoryId: values.categoryId,
                  lowStockThreshold: values.lowStockThreshold,
                }
              : p,
          ),
        );
        flash(id);
        showToast('success', 'Perubahan produk disimpan.');
      }
      setPanelOpen(false);
    }, FAKE_SAVE_MS);
  }

  const columns: Column<SampleProduct>[] = [
    {
      key: 'product',
      header: 'Produk',
      cell: (p) => (
        <div className="flex items-center gap-3">
          <ProductThumb />
          <div className="min-w-0">
            <p className="truncate text-body font-medium text-ink-900">{p.name}</p>
            <p className="text-caption text-ink-500">{p.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      className: 'hidden lg:table-cell',
      cell: (p) => <CategoryText id={p.categoryId} />,
    },
    { key: 'shops', header: 'Toko tertaut', cell: (p) => <ShopBadges product={p} /> },
    {
      key: 'stock',
      header: 'Stok',
      align: 'right',
      cell: (p) => <StockCell product={p} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      cell: (p) => (
        <IconButton
          icon={Pencil}
          label={`Ubah ${p.name}`}
          onClick={() => openPanel({ mode: 'edit', product: p })}
        />
      ),
    },
  ];

  const hasFilter = search !== '' || categoryFilter !== '';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-heading font-semibold">Produk</h1>
          <p className="max-w-[60ch] text-small text-ink-500">
            Stok induk semua produk. Angka ini yang dikirim ke setiap toko yang tertaut.
          </p>
        </div>
        {/* Di HP tombol ini diganti tombol limau di tengah menu bawah. */}
        <div className="hidden md:block">
          <Button icon={Plus} onClick={() => openPanel({ mode: 'create' })}>
            Tambah produk
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <StatCard
          label="Total produk"
          value={products.length}
          hint={`${products.filter((p) => p.listings.length > 0).length} tertaut ke marketplace`}
          icon={Package}
          highlight
        />
        <StatCard
          label="Stok menipis"
          value={lowCount}
          hint="Termasuk yang habis atau minus"
          icon={TriangleAlert}
          level={lowCount > 0 ? 'low' : 'normal'}
        />
        <StatCard
          label="Gagal sinkron"
          value={failedCount}
          hint="Produk dengan toko yang gagal diperbarui"
          icon={CircleX}
          level={failedCount > 0 ? 'out' : 'normal'}
        />
      </div>

      <section aria-label="Daftar produk" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="sm:flex-1">
            <TextField
              label="Cari produk"
              hideLabel
              type="search"
              icon={Search}
              placeholder="Cari nama atau SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="sm:w-56">
            <SelectField
              label="Filter kategori"
              hideLabel
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">Semua kategori</option>
              {sampleCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectField>
          </div>
        </div>

        <ResponsiveTable
          rows={visible}
          columns={columns}
          getKey={(p) => p.id}
          caption="Daftar produk"
          flashKeys={flashKeys}
          renderCard={(p) => (
            <button
              type="button"
              onClick={() => openPanel({ mode: 'edit', product: p })}
              aria-label={`Ubah ${p.name}`}
              className="flex w-full flex-col gap-3 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <ProductThumb />
                  <div className="min-w-0">
                    <p className="text-body font-medium text-ink-900">{p.name}</p>
                    <p className="text-caption text-ink-500">
                      {p.sku} · <CategoryText id={p.categoryId} />
                    </p>
                  </div>
                </div>
                <StockCell product={p} />
              </div>
              <ShopBadges product={p} />
            </button>
          )}
          empty={
            <EmptyState
              filtered={hasFilter}
              onReset={() => {
                setSearch('');
                setCategoryFilter('');
              }}
              onAdd={() => openPanel({ mode: 'create' })}
            />
          }
        />
        {visible.length > 0 && (
          <p className="text-small text-ink-500">
            Menampilkan {visible.length} dari {products.length} produk
          </p>
        )}
      </section>

      <Sheet
        open={panelOpen}
        onClose={() => !saving && setPanelOpen(false)}
        title={panel.mode === 'edit' ? 'Ubah produk' : 'Tambah produk'}
        description={
          panel.mode === 'edit'
            ? panel.product.sku
            : 'Produk baru belum tertaut ke toko. Tautkan dari halaman Marketplace.'
        }
        footer={
          <>
            <Button
              variant="outline"
              className="flex-1 md:flex-none"
              disabled={saving}
              onClick={() => setPanelOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" form={formId} loading={saving} className="flex-1">
              {panel.mode === 'edit' ? 'Simpan perubahan' : 'Simpan produk'}
            </Button>
          </>
        }
      >
        <ProductForm
          key={formKey}
          formId={formId}
          product={panel.mode === 'edit' ? panel.product : null}
          categories={sampleCategories}
          onSubmit={handleSubmit}
        />
      </Sheet>
    </div>
  );
}

// Seed Fase 8 baru membawa gambar contoh. Sementara itu kotak ikon netral.
function ProductThumb() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-green-100 text-green-700">
      <Package size={18} aria-hidden />
    </span>
  );
}

function CategoryText({ id }: { id: string | null }) {
  const name = id ? categoryName.get(id) : undefined;
  return name ? <span>{name}</span> : <span className="text-ink-500">Tanpa kategori</span>;
}

function ShopBadges({ product }: { product: SampleProduct }) {
  if (product.listings.length === 0) {
    return <span className="text-small text-ink-500">Belum tertaut</span>;
  }
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {product.listings.map((l) => (
        <SyncStatusLabel
          key={l.marketplace}
          status={l.syncStatus}
          shop={MARKETPLACE_LABELS[l.marketplace]}
        />
      ))}
    </div>
  );
}

const levelNote = { low: 'Menipis', out: 'Habis' } as const;

function StockCell({ product }: { product: SampleProduct }) {
  const level = stockLevel(product.stock, product.lowStockThreshold);
  return (
    <div className="flex shrink-0 flex-col items-end">
      <StockNumber value={product.stock} level={level} className="text-title" />
      {level !== 'normal' && (
        <span
          className={level === 'out' ? 'text-caption text-danger' : 'text-caption text-warning'}
        >
          {product.stock < 0 ? 'Minus (oversell)' : levelNote[level]}
        </span>
      )}
    </div>
  );
}

type EmptyStateProps = { filtered: boolean; onReset: () => void; onAdd: () => void };

// Pola DesktopEmptyState.jpg: ikon kecil, satu kalimat, lalu aksi.
function EmptyState({ filtered, onReset, onAdd }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-green-100 text-green-700">
        <PackageSearch size={24} aria-hidden />
      </span>
      <h2 className="text-title font-semibold">
        {filtered ? 'Tidak ada produk yang cocok' : 'Belum ada produk'}
      </h2>
      <p className="max-w-sm text-small text-ink-500">
        {filtered
          ? 'Coba kata kunci lain, atau hapus pencarian dan filter kategori.'
          : 'Tambahkan produk pertama, lalu tautkan ke Shopee atau Tokopedia.'}
      </p>
      <div className="mt-2 flex gap-3">
        {filtered ? (
          <Button variant="outline" onClick={onReset}>
            Hapus pencarian
          </Button>
        ) : (
          <Button icon={Plus} onClick={onAdd}>
            Tambah produk
          </Button>
        )}
      </div>
    </div>
  );
}
