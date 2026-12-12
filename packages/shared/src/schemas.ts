import { z } from 'zod';

// Skema input yang dipakai frontend (validasi form) dan backend (validasi
// request). Pesan error berbahasa Indonesia karena bisa tampil langsung di UI.

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(max, `${label} maksimal ${max} karakter`);

const nonNegativeInt = (label: string) =>
  z
    .number({ error: `${label} harus berupa angka` })
    .int(`${label} harus bilangan bulat`)
    .min(0, `${label} tidak boleh negatif`)
    .max(1_000_000, `${label} terlalu besar`);

export const idSchema = z.uuid('ID tidak valid');

export const profileUpdateSchema = z
  .object({
    fullName: requiredText('Nama', 100),
    businessName: requiredText('Nama usaha', 100),
  })
  .partial();

export const categoryInputSchema = z.object({
  name: requiredText('Nama kategori', 60),
});

export const productCreateSchema = z.object({
  sku: requiredText('SKU', 64),
  name: requiredText('Nama produk', 200),
  categoryId: idSchema.nullable().default(null),
  lowStockThreshold: nonNegativeInt('Batas stok menipis').default(0),
  // Stok awal dicatat di ledger sebagai penyesuaian, bukan ditulis langsung.
  initialStock: nonNegativeInt('Stok awal').default(0),
});

// Stok sengaja tidak ada di sini: stok hanya berubah lewat endpoint stok,
// supaya setiap perubahan tercatat di ledger.
export const productUpdateSchema = z
  .object({
    sku: requiredText('SKU', 64),
    name: requiredText('Nama produk', 200),
    categoryId: idSchema.nullable(),
    lowStockThreshold: nonNegativeInt('Batas stok menipis'),
  })
  .partial();

export const productListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  categoryId: idSchema.optional(),
});

export const stockAdjustmentSchema = z.object({
  type: z.enum(['in', 'out'], { error: 'Pilih stok masuk atau stok keluar' }),
  quantity: z
    .number({ error: 'Jumlah harus berupa angka' })
    .int('Jumlah harus bilangan bulat')
    .min(1, 'Jumlah minimal 1')
    .max(1_000_000, 'Jumlah terlalu besar'),
  note: z.string().trim().max(200, 'Catatan maksimal 200 karakter').optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;

// --- Marketplace ---

export const MARKETPLACES = ['shopee', 'tokopedia', 'tiktok', 'lazada'] as const;

export const marketplaceSchema = z.enum(MARKETPLACES, { error: 'Marketplace tidak dikenal' });

export const connectionCallbackSchema = z.object({
  code: requiredText('Kode otorisasi', 200),
});

export const linkListingSchema = z.object({
  connectionId: idSchema,
  externalItemId: requiredText('ID barang', 100),
  // null untuk barang tanpa varian.
  externalVariantId: requiredText('ID varian', 100).nullable().default(null),
});

// Tombol "Simulasikan pesanan masuk": satu barang toko simulator dipesan
// pembeli tiruan.
export const simulateOrderSchema = z.object({
  externalItemId: requiredText('ID barang', 100),
  externalVariantId: requiredText('ID varian', 100).nullable().default(null),
  quantity: z
    .number({ error: 'Jumlah harus berupa angka' })
    .int('Jumlah harus bilangan bulat')
    .min(1, 'Jumlah minimal 1')
    .max(100, 'Jumlah maksimal 100')
    .default(1),
});

export type Marketplace = z.infer<typeof marketplaceSchema>;
export type ConnectionCallbackInput = z.infer<typeof connectionCallbackSchema>;
export type LinkListingInput = z.infer<typeof linkListingSchema>;
export type SimulateOrderInput = z.infer<typeof simulateOrderSchema>;

// --- Billing ---

export const PLAN_CODES = ['free', 'starter', 'basic', 'pro'] as const;

// Ganti paket simulasi, tanpa pembayaran. Dipakai untuk upgrade maupun
// downgrade.
export const changePlanSchema = z.object({
  planCode: z.enum(PLAN_CODES, { error: 'Paket tidak dikenal' }),
});

export type PlanCode = (typeof PLAN_CODES)[number];
export type ChangePlanInput = z.infer<typeof changePlanSchema>;
