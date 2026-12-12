import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Membuat koneksi Drizzle ke Supabase lewat session pooler.
// Mengembalikan `close` supaya skrip seperti seed bisa menutup koneksi
// setelah selesai; tanpa itu proses Node tidak akan berhenti.
export function createDb(databaseUrl: string) {
  const client = postgres(databaseUrl, { max: 5 });
  const db = drizzle(client, { schema });
  return { db, close: () => client.end() };
}

export type Db = ReturnType<typeof createDb>['db'];

// Objek transaksi yang diterima callback db.transaction(). Fungsi yang
// harus berjalan di dalam transaksi (misalnya perubahan stok) meminta tipe
// ini, sehingga tidak bisa dipanggil di luar transaksi.
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
