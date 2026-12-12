import type { SimulateOrderInput } from '@uist/shared';
import { eq } from 'drizzle-orm';
import { createAdapterResolver } from '../adapters';
import type { SimulatedMarketplace } from '../adapters/simulator/catalog';
import * as simulator from '../adapters/simulator/simulator.service';
import type { WebhookDelivery } from '../adapters/simulator/webhook';
import { adjustStock } from '../modules/inventory/inventory.service';
import { connectWithCode } from '../modules/marketplace/connections.service';
import { linkListing } from '../modules/marketplace/listings.service';
import { createCategory } from '../modules/products/categories.service';
import { createProduct } from '../modules/products/products.service';
import { receiveWebhook } from '../modules/sync/webhook.service';
import type { Db } from './client';
import { categories, marketplaceConnections, products, simShops } from './schema';

/*
 * Isi akun demo untuk rekaman dan presentasi. Semua data dibuat lewat
 * service yang sama dengan app, bukan insert langsung, supaya hasilnya
 * sama persis dengan pemakaian sungguhan:
 * - produk dan stok awalnya tercatat di ledger,
 * - toko dihubungkan lewat alur izin simulator,
 * - listing ditautkan lewat linkListing, jadi stok toko simulator ikut
 *   disamakan dengan stok UIST,
 * - riwayat berasal dari stok manual dan pesanan simulasi yang benar-benar
 *   lewat webhook.
 *
 * Setiap kali seed dijalankan, data akun demo dikosongkan dulu, jadi demo
 * selalu mulai dari keadaan yang sama. Akun lain tidak disentuh.
 */

type DemoCategory = 'Kopi' | 'Kaos' | 'Kemasan' | 'Tas' | 'Bahan';

type DemoProduct = {
  sku: string;
  name: string;
  category: DemoCategory;
  stock: number;
  lowStockThreshold: number;
};

// SKU disamakan dengan katalog simulator (adapters/simulator/catalog.ts)
// supaya saran pencocokan SKU muncul di halaman Marketplace.
const demoProducts: DemoProduct[] = [
  {
    sku: 'KOPI-ROB-250',
    name: 'Kopi Bubuk Robusta Temanggung 250 g',
    category: 'Kopi',
    stock: 40,
    lowStockThreshold: 10,
  },
  {
    sku: 'KOPI-ARB-250',
    name: 'Kopi Bubuk Arabika Gayo 250 g',
    category: 'Kopi',
    stock: 18,
    lowStockThreshold: 10,
  },
  {
    sku: 'KOPI-SUSU-1L',
    name: 'Kopi Susu Gula Aren 1 Liter',
    category: 'Kopi',
    stock: 9,
    lowStockThreshold: 10,
  },
  {
    sku: 'KAOS-HTM-M',
    name: 'Kaos Polos Katun Combed 30s Hitam M',
    category: 'Kaos',
    stock: 30,
    lowStockThreshold: 8,
  },
  {
    sku: 'KAOS-HTM-L',
    name: 'Kaos Polos Katun Combed 30s Hitam L',
    category: 'Kaos',
    stock: 22,
    lowStockThreshold: 8,
  },
  {
    sku: 'KAOS-HTM-XL',
    name: 'Kaos Polos Katun Combed 30s Hitam XL',
    category: 'Kaos',
    stock: 4,
    lowStockThreshold: 5,
  },
  {
    sku: 'PCH-KRF-250',
    name: 'Standing Pouch Kraft Zipper 250 g isi 50',
    category: 'Kemasan',
    stock: 60,
    lowStockThreshold: 15,
  },
  {
    sku: 'CUP-8OZ-50',
    name: 'Paper Cup Kopi 8 oz isi 50',
    category: 'Kemasan',
    stock: 45,
    lowStockThreshold: 10,
  },
  {
    sku: 'GULA-AREN-500',
    name: 'Gula Aren Cair 500 ml',
    category: 'Bahan',
    stock: 15,
    lowStockThreshold: 5,
  },
  {
    sku: 'TOTE-KNVS-NTR',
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

// Riwayat awal supaya halaman Riwayat Stok tidak kosong. Urutannya
// dijalankan apa adanya.
type HistoryStep =
  | { kind: 'in' | 'out'; sku: string; quantity: number; note: string }
  | { kind: 'order'; marketplace: SimulatedMarketplace; sku: string; quantity: number };

const demoHistory: HistoryStep[] = [
  { kind: 'in', sku: 'KOPI-ROB-250', quantity: 20, note: 'Restok dari roastery' },
  { kind: 'order', marketplace: 'shopee', sku: 'KAOS-HTM-M', quantity: 2 },
  { kind: 'order', marketplace: 'tokopedia', sku: 'KOPI-ARB-250', quantity: 1 },
  { kind: 'out', sku: 'KAOS-HTM-L', quantity: 1, note: 'Barang cacat jahitan' },
  { kind: 'order', marketplace: 'shopee', sku: 'PCH-KRF-250', quantity: 5 },
];

// Lokasi produk di toko simulator untuk pesanan riwayat.
function orderItem(sku: string, marketplace: SimulatedMarketplace): SimulateOrderInput {
  const ref = demoListings.find((l) => l.sku === sku)?.[marketplace];
  if (!ref) throw new Error(`Produk ${sku} tidak tertaut di ${marketplace}`);
  return { ...ref, quantity: 1 };
}

// Menghapus semua data milik akun demo. Tabel turunan (listing, ledger,
// event, log sinkron, barang simulator) ikut terhapus lewat cascade.
async function resetDemoData(db: Db, userId: string) {
  await db.delete(marketplaceConnections).where(eq(marketplaceConnections.userId, userId));
  await db.delete(simShops).where(eq(simShops.ownerUserId, userId));
  await db.delete(products).where(eq(products.userId, userId));
  await db.delete(categories).where(eq(categories.userId, userId));
}

export async function seedDemoData(db: Db, userId: string, webOrigin: string) {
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
      initialStock: p.stock,
    });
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

  for (const step of demoHistory) {
    if (step.kind === 'order') {
      await simulator.placeOrder(db, deliver, userId, step.marketplace, {
        ...orderItem(step.sku, step.marketplace),
        quantity: step.quantity,
      });
    } else {
      await adjustStock(db, adapters, userId, productId(step.sku), {
        type: step.kind,
        quantity: step.quantity,
        note: step.note,
      });
    }
  }

  return {
    categories: categoryIds.size,
    products: productIds.size,
    linkedProducts: demoListings.length,
    historySteps: demoHistory.length,
  };
}
