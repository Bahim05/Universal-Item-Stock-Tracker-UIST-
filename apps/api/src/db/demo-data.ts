import type { SimulateOrderInput } from '@uist/shared';
import { and, eq } from 'drizzle-orm';
import { createAdapterResolver } from '../adapters';
import { PRODUCT_IMAGES, type SimulatedMarketplace } from '../adapters/simulator/catalog';
import * as simulator from '../adapters/simulator/simulator.service';
import type { WebhookDelivery } from '../adapters/simulator/webhook';
import { applyStockChange } from '../modules/inventory/inventory.service';
import { connectWithCode } from '../modules/marketplace/connections.service';
import { linkListing } from '../modules/marketplace/listings.service';
import { createCategory } from '../modules/products/categories.service';
import { createProduct } from '../modules/products/products.service';
import { receiveWebhook } from '../modules/sync/webhook.service';
import type { Db } from './client';
import { buildDemoHistory, type TodayOrder } from './demo-history';
import { categories, marketplaceConnections, products, simShops } from './schema';

/*
 * Isi akun demo untuk rekaman dan presentasi. Semua data dibuat lewat
 * service yang sama dengan app, bukan insert langsung, supaya hasilnya
 * sama persis dengan pemakaian sungguhan:
 * - produk dan stok awalnya tercatat di ledger,
 * - toko dihubungkan lewat alur izin simulator,
 * - listing ditautkan lewat linkListing, jadi stok toko simulator ikut
 *   disamakan dengan stok UIST,
 * - riwayat 14 hari (demo-history.ts) dicatat lewat service inventory
 *   dengan tanggal mundur, lalu pesanan hari ini benar-benar lewat webhook.
 *
 * Setiap kali seed dijalankan, data akun demo dikosongkan dulu, jadi demo
 * selalu mulai dari keadaan yang sama. Akun lain tidak disentuh.
 */

type DemoCategory = 'Kopi' | 'Kaos' | 'Kemasan' | 'Tas' | 'Bahan';

type DemoProduct = {
  sku: string;
  name: string;
  image: string;
  category: DemoCategory;
  // Stok setelah seluruh riwayat demo, yang terlihat saat demo dimulai.
  stock: number;
  lowStockThreshold: number;
};

// SKU disamakan dengan katalog simulator (adapters/simulator/catalog.ts)
// supaya saran pencocokan SKU muncul di halaman Marketplace.
const demoProducts: DemoProduct[] = [
  {
    sku: 'KOPI-ROB-250',
    image: PRODUCT_IMAGES.kopiRobusta,
    name: 'Kopi Bubuk Robusta Temanggung 250 g',
    category: 'Kopi',
    stock: 42,
    lowStockThreshold: 10,
  },
  {
    sku: 'KOPI-ARB-250',
    image: PRODUCT_IMAGES.kopiArabika,
    name: 'Kopi Bubuk Arabika Gayo 250 g',
    category: 'Kopi',
    stock: 12,
    lowStockThreshold: 10,
  },
  {
    sku: 'KOPI-SUSU-1L',
    image: PRODUCT_IMAGES.kopiSusu,
    name: 'Kopi Susu Gula Aren 1 Liter',
    category: 'Kopi',
    stock: 7,
    lowStockThreshold: 10,
  },
  {
    sku: 'KAOS-HTM-M',
    image: PRODUCT_IMAGES.kaosHitam,
    name: 'Kaos Polos Katun Combed 30s Hitam M',
    category: 'Kaos',
    stock: 9,
    lowStockThreshold: 8,
  },
  {
    sku: 'KAOS-HTM-L',
    image: PRODUCT_IMAGES.kaosHitam,
    name: 'Kaos Polos Katun Combed 30s Hitam L',
    category: 'Kaos',
    stock: 18,
    lowStockThreshold: 8,
  },
  {
    sku: 'KAOS-HTM-XL',
    image: PRODUCT_IMAGES.kaosHitam,
    name: 'Kaos Polos Katun Combed 30s Hitam XL',
    category: 'Kaos',
    stock: 4,
    lowStockThreshold: 5,
  },
  {
    sku: 'PCH-KRF-250',
    image: PRODUCT_IMAGES.pouchKraft,
    name: 'Standing Pouch Kraft Zipper 250 g isi 50',
    category: 'Kemasan',
    stock: 55,
    lowStockThreshold: 15,
  },
  {
    sku: 'CUP-8OZ-50',
    image: PRODUCT_IMAGES.paperCup,
    name: 'Paper Cup Kopi 8 oz isi 50',
    category: 'Kemasan',
    stock: 45,
    lowStockThreshold: 10,
  },
  {
    sku: 'GULA-AREN-500',
    image: PRODUCT_IMAGES.gulaAren,
    name: 'Gula Aren Cair 500 ml',
    category: 'Bahan',
    stock: 15,
    lowStockThreshold: 5,
  },
  {
    sku: 'TOTE-KNVS-NTR',
    image: PRODUCT_IMAGES.totebag,
    name: 'Totebag Kanvas Natural Polos',
    category: 'Tas',
    stock: 8,
    lowStockThreshold: 3,
  },
];

type ItemRef = { externalItemId: string; externalVariantId: string | null };
const item = (externalItemId: string, externalVariantId: string | null = null): ItemRef => ({
  externalItemId,
  externalVariantId,
});

// Tujuh produk ditautkan, jadi paket Gratis (10 produk) masih punya sisa
// tiga untuk diperagakan saat demo: GULA-AREN-500 (ada saran SKU di
// Tokopedia), KAOS-HTM-XL (ada saran di Shopee), dan TOTE-KNVS-NTR (barang
// Shopee tanpa SKU, jadi harus dipilih manual).
const demoListings: { sku: string; shopee?: ItemRef; tokopedia?: ItemRef }[] = [
  { sku: 'KOPI-ROB-250', shopee: item('22014530871'), tokopedia: item('3301827710') },
  { sku: 'KOPI-ARB-250', shopee: item('22014530872'), tokopedia: item('3301827711') },
  // SKU kopi susu di Shopee ditulis berbeda (KOPISUSU1L), jadi tautan ini
  // contoh barang yang dipasangkan manual.
  { sku: 'KOPI-SUSU-1L', shopee: item('22014530873'), tokopedia: item('3301827712') },
  { sku: 'KAOS-HTM-M', shopee: item('22014530874', '180331202'), tokopedia: item('3301827713') },
  { sku: 'KAOS-HTM-L', shopee: item('22014530874', '180331203'), tokopedia: item('3301827714') },
  { sku: 'PCH-KRF-250', shopee: item('22014530876'), tokopedia: item('3301827715') },
  { sku: 'CUP-8OZ-50', shopee: item('22014530877'), tokopedia: item('3301827716') },
];

// Lokasi produk di toko simulator untuk pesanan hari ini.
function orderItem(order: TodayOrder): SimulateOrderInput {
  const ref = demoListings.find((l) => l.sku === order.sku)?.[order.marketplace];
  if (!ref) throw new Error(`Produk ${order.sku} tidak tertaut di ${order.marketplace}`);
  return { ...ref, quantity: order.quantity };
}

// Menghapus semua data milik akun demo. Tabel turunan (listing, ledger,
// event, log sinkron, barang simulator) ikut terhapus lewat cascade.
async function resetDemoData(db: Db, userId: string) {
  await db.delete(marketplaceConnections).where(eq(marketplaceConnections.userId, userId));
  await db.delete(simShops).where(eq(simShops.ownerUserId, userId));
  await db.delete(products).where(eq(products.userId, userId));
  await db.delete(categories).where(eq(categories.userId, userId));
}

export async function seedDemoData(db: Db, userId: string, webOrigin: string, now = new Date()) {
  await resetDemoData(db, userId);
  const adapters = createAdapterResolver({ db, webOrigin });

  const categoryIds = new Map<DemoCategory, string>();
  for (const name of ['Kopi', 'Kaos', 'Kemasan', 'Bahan', 'Tas'] as const) {
    const created = await createCategory(db, userId, { name });
    if (!created) throw new Error(`Kategori demo ${name} gagal dibuat`);
    categoryIds.set(name, created.id);
  }

  const productIds = new Map<string, string>();
  for (const p of demoProducts) {
    const created = await createProduct(db, userId, {
      sku: p.sku,
      name: p.name,
      categoryId: categoryIds.get(p.category) ?? null,
      lowStockThreshold: p.lowStockThreshold,
      // Stok awal dicatat bersama riwayat, dengan tanggal mundur.
      initialStock: 0,
    });
    // Unggah gambar oleh pengguna belum ada, jadi seed mengisinya langsung.
    await db
      .update(products)
      .set({ imagePath: p.image })
      .where(and(eq(products.id, created.id), eq(products.userId, userId)));
    productIds.set(p.sku, created.id);
  }
  const productId = (sku: string) => {
    const id = productIds.get(sku);
    if (!id) throw new Error(`Produk demo ${sku} tidak ada`);
    return id;
  };

  // Alur izin simulator yang sama dengan tombol Hubungkan: penjual
  // menekan Izinkan, lalu kode dari alamat callback ditukar dengan token.
  const connectionIds = new Map<SimulatedMarketplace, string>();
  for (const marketplace of ['shopee', 'tokopedia'] as const) {
    const { redirectUrl } = await simulator.authorize(db, webOrigin, userId, marketplace);
    const code = new URL(redirectUrl).searchParams.get('code');
    if (!code) throw new Error('Simulator tidak mengembalikan kode izin');
    const connection = await connectWithCode(db, adapters, userId, marketplace, code);
    connectionIds.set(marketplace, connection.id);
  }

  // Riwayat dicatat sebelum produk ditautkan, supaya saat ditautkan stok
  // toko simulator langsung sama dengan stok UIST. Satu transaksi: kalau
  // gagal di tengah, tidak ada riwayat setengah jadi.
  const history = buildDemoHistory(demoProducts, now);
  await db.transaction(async (tx) => {
    for (const event of history.events) {
      await applyStockChange(tx, {
        userId,
        productId: productId(event.sku),
        delta: event.delta,
        reason: event.reason,
        connectionId: event.marketplace ? connectionIds.get(event.marketplace) : null,
        reference: event.reference,
        createdBy: event.marketplace ? null : userId,
        occurredAt: event.at,
      });
    }
  });

  for (const listing of demoListings) {
    for (const marketplace of ['shopee', 'tokopedia'] as const) {
      const ref = listing[marketplace];
      const connectionId = connectionIds.get(marketplace);
      if (!ref || !connectionId) continue;
      const linked = await linkListing(db, adapters, userId, productId(listing.sku), {
        connectionId,
        ...ref,
      });
      if (linked.syncStatus !== 'synced') {
        throw new Error(`Gagal menyamakan stok ${listing.sku} di ${marketplace}`);
      }
    }
  }

  // Webhook pesanan diteruskan langsung ke service penerima webhook, sama
  // dengan yang dijalankan route /webhooks/:marketplace.
  const deliver: WebhookDelivery = async (marketplace, payload) => ({
    status: 200,
    body: await receiveWebhook(db, adapters, marketplace, payload),
  });
  for (const order of history.today) {
    await simulator.placeOrder(db, deliver, userId, order.marketplace, orderItem(order));
  }

  return {
    categories: categoryIds.size,
    products: productIds.size,
    linkedProducts: demoListings.length,
    historySteps: history.events.length + history.today.length,
  };
}
