import {
  boolean,
  customType,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUsers } from 'drizzle-orm/supabase';

// Skema ini adalah sumber kebenaran struktur database. File SQL di
// ./migrations dibuat otomatis dari sini oleh `pnpm db:generate`.
// Semua tabel memakai .enableRLS(): backend tersambung sebagai role
// postgres yang mengabaikan RLS, sedangkan RLS tanpa policy menutup akses
// lewat Data API Supabase memakai publishable key. Lihat docs/05-database.md.

const id = () => uuid('id').primaryKey().defaultRandom();
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
// $onUpdate diisi oleh Drizzle setiap kali baris di-update lewat aplikasi.
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// Drizzle belum punya tipe bytea bawaan.
const bytea = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType: () => 'bytea',
  toDriver: (value) => Buffer.from(value),
});

export const marketplaceEnum = pgEnum('marketplace', ['shopee', 'tokopedia', 'tiktok', 'lazada']);
export const connectionStatusEnum = pgEnum('connection_status', [
  'connected',
  'expired',
  'disconnected',
]);
export const listingSyncStatusEnum = pgEnum('listing_sync_status', ['synced', 'pending', 'failed']);
export const stockMovementReasonEnum = pgEnum('stock_movement_reason', [
  'manual_in',
  'manual_out',
  'marketplace_order',
  'order_cancelled',
  'adjustment',
]);
export const inboundEventTypeEnum = pgEnum('inbound_event_type', [
  'order_created',
  'order_cancelled',
]);
export const inboundEventStatusEnum = pgEnum('inbound_event_status', [
  'received',
  'processed',
  'failed',
]);
export const syncLogStatusEnum = pgEnum('sync_log_status', ['success', 'failed']);

export const plans = pgTable('plans', {
  id: id(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  priceMonthly: integer('price_monthly').notNull(),
  // null berarti tak terbatas.
  maxLinkedProducts: integer('max_linked_products'),
  maxConnections: integer('max_connections'),
  historyDays: integer('history_days'),
  canImportAll: boolean('can_import_all').notNull(),
  hasEmailNotification: boolean('has_email_notification').notNull(),
  hasWhatsappNotification: boolean('has_whatsapp_notification').notNull(),
  hasSalesReport: boolean('has_sales_report').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS();

export const profiles = pgTable('profiles', {
  // Sama dengan id akun di Supabase Auth. Menghapus akun ikut menghapus
  // profil, dan lewat cascade di tabel lain, semua data pengguna itu.
  id: uuid('id')
    .primaryKey()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  businessName: text('business_name').notNull(),
  planId: uuid('plan_id')
    .notNull()
    .references(() => plans.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS();

export const categories = pgTable(
  'categories',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.userId, t.name)],
).enableRLS();

export const products = pgTable(
  'products',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    // Menghapus kategori tidak menghapus produknya, hanya mengosongkan kategori.
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    sku: text('sku').notNull(),
    name: text('name').notNull(),
    imagePath: text('image_path'),
    // Boleh negatif (oversell). Hanya diubah lewat service inventory,
    // dalam transaksi yang sama dengan insert ke stock_movements.
    stockOnHand: integer('stock_on_hand').notNull().default(0),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.userId, t.sku)],
).enableRLS();

// Foto yang diunggah penjual. Disimpan di database untuk prototype (tanpa
// layanan penyimpanan tambahan); ukurannya dibatasi. Satu foto per produk,
// dan ikut terhapus bersama produknya.
export const productImages = pgTable('product_images', {
  id: id(),
  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  productId: uuid('product_id')
    .notNull()
    .unique()
    .references(() => products.id, { onDelete: 'cascade' }),
  contentType: text('content_type').notNull(),
  data: bytea('data').notNull(),
  createdAt: createdAt(),
}).enableRLS();

export const CONNECTION_SHOP_UNIQUE = 'marketplace_connections_shop_unique';

export const marketplaceConnections = pgTable(
  'marketplace_connections',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    marketplace: marketplaceEnum('marketplace').notNull(),
    shopName: text('shop_name').notNull(),
    externalShopId: text('external_shop_id').notNull(),
    // Token tiruan dari simulator. Enkripsi ditunda sampai ada token asli.
    accessToken: text('access_token').notNull(),
    refreshToken: text('refresh_token'),
    status: connectionStatusEnum('status').notNull().default('connected'),
    connectedAt: timestamp('connected_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // Satu toko per marketplace per pengguna.
    unique().on(t.userId, t.marketplace),
    // Satu toko marketplace hanya terhubung ke satu akun UIST. Webhook datang
    // tanpa login dan pemiliknya dicari lewat pasangan ini, jadi hasilnya
    // harus selalu satu baris.
    unique(CONNECTION_SHOP_UNIQUE).on(t.marketplace, t.externalShopId),
  ],
).enableRLS();

export const LISTING_PRODUCT_CONNECTION_UNIQUE = 'listings_product_connection_unique';

export const listings = pgTable(
  'listings',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    connectionId: uuid('connection_id')
      .notNull()
      .references(() => marketplaceConnections.id, { onDelete: 'cascade' }),
    externalItemId: text('external_item_id').notNull(),
    externalVariantId: text('external_variant_id'),
    externalImageUrl: text('external_image_url'),
    lastPushedStock: integer('last_pushed_stock'),
    syncStatus: listingSyncStatusEnum('sync_status').notNull().default('pending'),
    lastError: text('last_error'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // NULLS NOT DISTINCT: tanpa ini PostgreSQL menganggap dua varian null
    // berbeda, sehingga listing ganda tanpa varian tetap bisa masuk.
    unique().on(t.connectionId, t.externalItemId, t.externalVariantId).nullsNotDistinct(),
    // Satu produk paling banyak satu listing per toko, supaya sinkronisasi
    // cukup mendorong satu angka per toko. Namanya ditulis sendiri karena
    // service membedakan pelanggaran constraint ini dari yang di atas.
    unique(LISTING_PRODUCT_CONNECTION_UNIQUE).on(t.productId, t.connectionId),
  ],
).enableRLS();

// Ledger: catatan setiap perubahan stok. Hanya ditambah, tidak pernah
// diubah, jadi tidak punya updated_at.
export const stockMovements = pgTable('stock_movements', {
  id: id(),
  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  delta: integer('delta').notNull(),
  reason: stockMovementReasonEnum('reason').notNull(),
  connectionId: uuid('connection_id').references(() => marketplaceConnections.id, {
    onDelete: 'set null',
  }),
  reference: text('reference'),
  balanceAfter: integer('balance_after').notNull(),
  // null kalau perubahan datang dari sistem (misalnya pesanan marketplace).
  createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}).enableRLS();

export const inboundEvents = pgTable(
  'inbound_events',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    connectionId: uuid('connection_id')
      .notNull()
      .references(() => marketplaceConnections.id, { onDelete: 'cascade' }),
    externalEventId: text('external_event_id').notNull(),
    eventType: inboundEventTypeEnum('event_type').notNull(),
    payload: jsonb('payload').notNull(),
    status: inboundEventStatusEnum('status').notNull().default('received'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    // created_at sekaligus menjadi waktu event diterima.
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  // Kunci idempotency: event yang sama dari toko yang sama ditolak database.
  (t) => [unique().on(t.connectionId, t.externalEventId)],
).enableRLS();

export const syncLogs = pgTable('sync_logs', {
  id: id(),
  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  listingId: uuid('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  targetStock: integer('target_stock').notNull(),
  status: syncLogStatusEnum('status').notNull(),
  attempts: integer('attempts').notNull().default(1),
  error: text('error'),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS();

// --- Marketplace simulator ---
// Dua tabel di bawah ini berperan sebagai "server marketplace" tiruan untuk
// demo, bukan data UIST. Hanya kode di src/adapters/simulator yang boleh
// membacanya; modul UIST mengakses toko lewat adapter, sama seperti nanti
// mengakses Shopee asli. Query simulator menyaring berdasarkan toko dan
// token, bukan user_id, karena marketplace asli tidak mengenal pengguna UIST.

export const simShops = pgTable(
  'sim_shops',
  {
    id: id(),
    // Penjual pemilik toko tiruan. Dipakai untuk membuat satu toko per
    // pengguna per marketplace dan menghapusnya bersama akun.
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    marketplace: marketplaceEnum('marketplace').notNull(),
    externalShopId: text('external_shop_id').notNull(),
    shopName: text('shop_name').notNull(),
    // null sampai toko pertama kali diizinkan terhubung ke UIST.
    accessToken: text('access_token'),
    // Kode otorisasi sekali pakai. Dikosongkan begitu ditukar dengan token.
    authCode: text('auth_code').unique(),
    authCodeExpiresAt: timestamp('auth_code_expires_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.ownerUserId, t.marketplace), unique().on(t.marketplace, t.externalShopId)],
).enableRLS();

// Satu baris = satu varian barang di toko tiruan.
export const simItems = pgTable(
  'sim_items',
  {
    id: id(),
    shopId: uuid('shop_id')
      .notNull()
      .references(() => simShops.id, { onDelete: 'cascade' }),
    externalItemId: text('external_item_id').notNull(),
    externalVariantId: text('external_variant_id'),
    name: text('name').notNull(),
    variantName: text('variant_name'),
    // SKU yang diisi penjual di marketplace. Boleh kosong, seperti aslinya.
    sku: text('sku'),
    imageUrl: text('image_url'),
    stock: integer('stock').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.shopId, t.externalItemId, t.externalVariantId).nullsNotDistinct()],
).enableRLS();
