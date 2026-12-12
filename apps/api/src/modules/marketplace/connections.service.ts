import { MARKETPLACE_LABELS, type Marketplace } from '@uist/shared';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db } from '../../db/client';
import { violatedUniqueConstraint } from '../../db/errors';
import { CONNECTION_SHOP_UNIQUE } from '../../db/schema';
import { conflict, notFound } from '../../lib/errors';
import { assertCanConnect } from '../billing/billing.service';
import * as repo from './connections.repository';

const alreadyConnected = (marketplace: Marketplace) =>
  conflict(
    `Toko ${MARKETPLACE_LABELS[marketplace]} sudah terhubung. Putuskan dulu kalau ingin mengganti toko`,
  );

export function listConnections(db: Db, userId: string) {
  return repo.listConnections(db, userId);
}

// Langkah 1 menghubungkan toko: alamat halaman izin marketplace.
// Ditolak lebih awal kalau marketplace itu sudah terhubung, supaya penjual
// tidak sempat menekan Izinkan untuk koneksi yang pasti gagal.
export async function getAuthUrl(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  marketplace: Marketplace,
) {
  const adapter = adapters(marketplace);
  if (await repo.connectionExists(db, userId, marketplace)) {
    throw alreadyConnected(marketplace);
  }
  await assertCanConnect(db, userId);
  return { url: adapter.getAuthUrl() };
}

// Langkah 3: halaman callback mengirim kode dari marketplace, lalu kode
// ditukar dengan token toko dan koneksinya disimpan.
export async function connectWithCode(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  marketplace: Marketplace,
  code: string,
) {
  const adapter = adapters(marketplace);
  // Dicek sebelum menukar kode: penukaran menerbitkan token baru dan
  // membuat token koneksi lama tidak berlaku lagi.
  if (await repo.connectionExists(db, userId, marketplace)) {
    throw alreadyConnected(marketplace);
  }
  // Dicek ulang: paket bisa saja diganti setelah halaman izin dibuka.
  await assertCanConnect(db, userId);
  const shop = await adapter.exchangeCode(code);
  try {
    return await repo.insertConnection(db, {
      userId,
      marketplace,
      shopName: shop.shopName,
      externalShopId: shop.externalShopId,
      accessToken: shop.accessToken,
      refreshToken: shop.refreshToken,
      status: 'connected',
    });
  } catch (err) {
    const constraint = violatedUniqueConstraint(err);
    if (constraint === CONNECTION_SHOP_UNIQUE) {
      throw conflict('Toko ini sudah terhubung ke akun UIST lain');
    }
    // Dua callback bersamaan: unique (user_id, marketplace) menolak yang kedua.
    if (constraint) throw alreadyConnected(marketplace);
    throw err;
  }
}

export async function disconnect(db: Db, userId: string, connectionId: string) {
  if (!(await repo.deleteConnection(db, userId, connectionId))) {
    throw notFound('Toko tidak ditemukan');
  }
}

// Koneksi lengkap dengan token, untuk service lain yang perlu memanggil
// adapter atas nama toko ini.
export async function getConnectionWithCredentials(db: Db, userId: string, connectionId: string) {
  const connection = await repo.findConnection(db, userId, connectionId);
  if (!connection) throw notFound('Toko tidak ditemukan');
  return connection;
}

// Pemilik toko untuk webhook yang masuk. undefined kalau toko itu tidak
// terhubung ke akun UIST mana pun.
export function findConnectionByShop(db: Db, marketplace: Marketplace, externalShopId: string) {
  return repo.findConnectionByShop(db, marketplace, externalShopId);
}
