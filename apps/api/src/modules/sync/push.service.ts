import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db } from '../../db/client';
import { AppError, conflict, notFound } from '../../lib/errors';
import * as repo from './sync.repository';

// Mendorong stok induk ke listing marketplace dan mencatat hasilnya.
// Dipanggil setelah transaksi perubahan stok selesai, bukan di dalamnya,
// supaya baris produk tidak terkunci selama menunggu balasan marketplace.
// File ini sengaja tidak mengimpor modul inventory, karena inventory yang
// memanggilnya (dua file yang saling mengimpor sulit diikuti).

// Stok induk boleh negatif (oversell), tetapi marketplace hanya menerima
// angka 0 ke atas.
const pushableStock = (stockOnHand: number) => Math.max(stockOnHand, 0);

// Pesan AppError dari adapter memang ditulis untuk penjual (misalnya
// "Hubungkan ulang toko ini"). Error lain bisa berisi detail teknis, jadi
// diganti pesan umum dan detailnya hanya masuk log server.
function errorMessage(err: unknown) {
  if (err instanceof AppError) return err.message;
  console.error(err);
  return 'Gagal menghubungi marketplace. Coba lagi nanti';
}

// Mengirim angka ke marketplace. Mengembalikan pesan error, atau null kalau
// berhasil. Tidak pernah melempar, supaya satu listing yang gagal tidak
// menghentikan listing lain.
async function sendStock(adapters: AdapterResolver, target: repo.PushTarget, quantity: number) {
  try {
    await adapters(target.marketplace).updateStock(
      { externalShopId: target.externalShopId, accessToken: target.accessToken },
      { externalItemId: target.externalItemId, externalVariantId: target.externalVariantId },
      quantity,
    );
    return null;
  } catch (err) {
    return errorMessage(err);
  }
}

// Push biasa: hasilnya dicatat sebagai baris sync_logs baru.
async function pushAndLog(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  target: repo.PushTarget,
) {
  const targetStock = pushableStock(target.stockOnHand);
  const error = await sendStock(adapters, target, targetStock);
  return db.transaction(async (tx) => {
    const listing = await repo.updateListingSync(tx, userId, target.listingId, {
      targetStock,
      error,
    });
    // Listing dilepas saat push berjalan: tidak ada yang perlu dicatat.
    if (!listing) return undefined;
    await repo.insertSyncLog(tx, {
      userId,
      listingId: target.listingId,
      targetStock,
      status: error === null ? 'success' : 'failed',
      error,
    });
    return listing;
  });
}

// Mendorong stok satu produk ke listing-listingnya. excludeConnectionId diisi
// toko asal pesanan: toko itu sudah mengubah stoknya sendiri saat pesanan
// terjadi.
export async function pushProductStock(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  productId: string,
  options: { excludeConnectionId?: string } = {},
) {
  const targets = await repo.listPushTargets(db, userId, productId, options.excludeConnectionId);
  return Promise.all(targets.map((target) => pushAndLog(db, adapters, userId, target)));
}

// Push pertama untuk listing yang baru ditautkan: stok di marketplace
// diganti stok UIST.
export async function pushListing(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  listingId: string,
) {
  const target = await repo.findPushTarget(db, userId, listingId);
  if (!target) throw notFound('Listing tidak ditemukan');
  return pushAndLog(db, adapters, userId, target);
}

// Tombol "Coba lagi" untuk listing yang gagal disinkronkan. Yang didorong
// stok terbaru, bukan angka saat kegagalan terjadi, karena stok bisa sudah
// berubah lagi sejak itu. Log gagal terakhir diperbarui (attempts + 1),
// bukan ditambah baris baru.
export async function retryListing(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  listingId: string,
) {
  const target = await repo.findPushTarget(db, userId, listingId);
  if (!target) throw notFound('Listing tidak ditemukan');
  if (target.syncStatus !== 'failed') {
    throw conflict('Listing ini tidak sedang gagal disinkronkan');
  }

  const targetStock = pushableStock(target.stockOnHand);
  const error = await sendStock(adapters, target, targetStock);
  const status = error === null ? 'success' : 'failed';

  const listing = await db.transaction(async (tx) => {
    const updated = await repo.updateListingSync(tx, userId, listingId, { targetStock, error });
    if (!updated) return undefined;
    const log = await repo.findLatestFailedLog(tx, userId, listingId);
    if (log) {
      await repo.updateSyncLogAttempt(tx, userId, log.id, { targetStock, status, error });
    } else {
      // Listing gagal selalu punya log gagal, tetapi kalau tidak ada,
      // hasil percobaan ini tetap dicatat.
      await repo.insertSyncLog(tx, { userId, listingId, targetStock, status, error });
    }
    return updated;
  });
  if (!listing) throw notFound('Listing tidak ditemukan');
  return listing;
}
