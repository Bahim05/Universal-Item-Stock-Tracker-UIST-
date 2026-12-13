import { MARKETPLACE_LABELS, type Product, type ProductListItem } from '@uist/shared';
import { PackageSearch, Pencil, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button, IconButton } from '../../components/Button';
import { SelectField, TextField } from '../../components/Field';
import { LoadError } from '../../components/LoadError';
import { type Column, ResponsiveTable } from '../../components/ResponsiveTable';
import { Skeleton } from '../../components/Skeleton';
import { useFlashOnChange } from '../../lib/use-flash-on-change';
import { useCategories, useProducts } from './api';
import { CategorySheet } from './CategorySheet';
import { ProductSheet } from './ProductSheet';
import { ProductThumb, ShopCell, ShopStatuses, StockCell } from './parts';

// Nilai khusus di dropdown filter untuk membuka panel Kelola kategori.
const MANAGE_CATEGORIES = '__kelola__';

// Satu kolom per marketplace yang dilayani simulator.
const SHOP_COLUMNS = ['shopee', 'tokopedia'] as const;

export function ProductsPage() {
  const products = useProducts();
  const categories = useCategories();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  // Naik setiap kali panel dibuka, supaya isi form lama tidak terbawa.
  const [formKey, setFormKey] = useState(0);

  function openPanel(product: Product | null) {
    setEditing(product);
    setFormKey((n) => n + 1);
    setPanelOpen(true);
  }

  // Tombol tambah di menu bawah HP membuka /produk?tambah=1. Panel tambah
  // dibuka, lalu parameter itu dihapus dari alamat supaya panel tidak
  // terbuka lagi saat halaman dimuat ulang.
  const [searchParams, setSearchParams] = useSearchParams();
  const wantsAdd = searchParams.get('tambah') === '1';
  useEffect(() => {
    if (!wantsAdd) return;
    setEditing(null);
    setFormKey((n) => n + 1);
    setPanelOpen(true);
    setSearchParams({}, { replace: true });
  }, [wantsAdd, setSearchParams]);

  const list = products.data ?? [];
  // Kalau kategori yang sedang difilter dihapus, filter kembali ke semua.
  const activeCategory = (categories.data ?? []).some((c) => c.id === categoryFilter)
    ? categoryFilter
    : '';

  // Baris produk yang baru ditambah, diubah, atau stoknya berubah (misalnya
  // karena pesanan dari marketplace) disorot sebentar.
  const flashRows = useMemo(
    () =>
      products.data?.map(
        (p) =>
          [
            p.id,
            `${p.name}|${p.stockOnHand}|${p.listings.map((l) => l.syncStatus).join(',')}`,
          ] as const,
      ),
    [products.data],
  );
  const flashKeys = useFlashOnChange(flashRows);
  const categoryName = useMemo(
    () => new Map((categories.data ?? []).map((c) => [c.id, c.name])),
    [categories.data],
  );

  // Pencarian dan filter dijalankan di browser: daftar produk penjual UMKM
  // cukup kecil, dan hasilnya langsung terlihat tanpa menunggu server.
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return list.filter(
      (p) =>
        (activeCategory === '' || p.categoryId === activeCategory) &&
        (term === '' || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term)),
    );
  }, [list, search, activeCategory]);

  const linkedCount = list.filter((p) => p.listings.length > 0).length;

  const categoryOf = (id: string | null) => (id ? categoryName.get(id) : undefined);
  const categoryText = (id: string | null) => {
    const name = categoryOf(id);
    return name ? <span>{name}</span> : <span className="text-ink-500">Tanpa kategori</span>;
  };

  const columns: Column<ProductListItem>[] = [
    {
      key: 'product',
      header: 'Produk',
      cell: (p) => (
        <Link to={`/produk/${p.id}`} className="group flex items-center gap-3">
          <ProductThumb name={p.name} category={categoryOf(p.categoryId)} image={p.imagePath} />
          <span className="min-w-0">
            <span className="block text-body font-medium text-ink-900 group-hover:underline">
              {p.name}
            </span>
            <span className="block text-caption text-ink-500">{p.sku}</span>
          </span>
        </Link>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      className: 'hidden xl:table-cell',
      cell: (p) => categoryText(p.categoryId),
    },
    ...SHOP_COLUMNS.map((marketplace) => ({
      key: marketplace,
      header: MARKETPLACE_LABELS[marketplace],
      cell: (p: ProductListItem) => <ShopCell listings={p.listings} marketplace={marketplace} />,
    })),
    {
      key: 'stock',
      header: 'Stok',
      align: 'right',
      cell: (p) => <StockCell stock={p.stockOnHand} lowStockThreshold={p.lowStockThreshold} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      cell: (p) => (
        <IconButton icon={Pencil} label={`Ubah ${p.name}`} onClick={() => openPanel(p)} />
      ),
    },
  ];

  const hasFilter = search !== '' || activeCategory !== '';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-heading font-semibold">Produk</h1>
          <p className="max-w-[60ch] text-small text-ink-500">
            Stok induk semua produk. Angka ini yang dikirim ke setiap toko yang tertaut.
          </p>
        </div>
        {/* Di HP tombol ini diganti tombol tambah di tengah menu bawah. */}
        <div className="hidden md:block">
          <Button icon={Plus} onClick={() => openPanel(null)}>
            Tambah produk
          </Button>
        </div>
      </header>

      {products.isError ? (
        <LoadError error={products.error} onRetry={() => products.refetch()} />
      ) : (
        <section aria-label="Daftar produk">
          {products.isPending ? (
            <ListSkeleton />
          ) : (
            <ResponsiveTable
              rows={visible}
              columns={columns}
              getKey={(p) => p.id}
              caption="Daftar produk"
              flashKeys={flashKeys}
              toolbar={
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
                      value={activeCategory}
                      onChange={(e) => {
                        // Pilihan terakhir bukan filter, melainkan pintu ke
                        // panel Kelola kategori. Filter aktif tidak berubah.
                        if (e.target.value === MANAGE_CATEGORIES) {
                          setManageOpen(true);
                          return;
                        }
                        setCategoryFilter(e.target.value);
                      }}
                    >
                      <option value="">Semua kategori</option>
                      {(categories.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                      <option value={MANAGE_CATEGORIES}>Kelola kategori…</option>
                    </SelectField>
                  </div>
                </div>
              }
              footer={`Menampilkan ${visible.length} dari ${list.length} produk · ${linkedCount} tertaut ke marketplace`}
              renderCard={(p) => (
                <Link to={`/produk/${p.id}`} className="flex w-full flex-col gap-3">
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <ProductThumb
                        name={p.name}
                        category={categoryOf(p.categoryId)}
                        image={p.imagePath}
                      />
                      <span className="min-w-0">
                        <span className="block text-body font-medium text-ink-900">{p.name}</span>
                        <span className="block text-caption text-ink-500">
                          {p.sku} · {categoryText(p.categoryId)}
                        </span>
                      </span>
                    </span>
                    <StockCell stock={p.stockOnHand} lowStockThreshold={p.lowStockThreshold} />
                  </span>
                  <ShopStatuses listings={p.listings} />
                </Link>
              )}
              empty={
                <EmptyState
                  filtered={hasFilter}
                  onReset={() => {
                    setSearch('');
                    setCategoryFilter('');
                  }}
                  onAdd={() => openPanel(null)}
                />
              }
            />
          )}
        </section>
      )}

      <ProductSheet
        open={panelOpen}
        product={editing}
        formKey={formKey}
        onClose={() => setPanelOpen(false)}
      />
      <CategorySheet
        open={manageOpen}
        categories={categories.data ?? []}
        products={list}
        onClose={() => setManageOpen(false)}
      />
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-paper p-5 shadow-card">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-5 w-12" />
        </div>
      ))}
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
