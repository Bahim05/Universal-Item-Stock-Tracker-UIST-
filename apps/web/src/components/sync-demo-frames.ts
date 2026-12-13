import type { SyncStatus } from '@uist/shared';

export type DemoShop = 'shopee' | 'tokopedia';

export const DEMO_SHOPS: Record<DemoShop, string> = {
  shopee: 'Shopee',
  tokopedia: 'Tokopedia',
};

// Kejadian yang diperagakan: pesanan dari satu toko, atau stok masuk yang
// dicatat penjual di UIST.
type DemoEvent =
  | { kind: 'order'; shop: DemoShop; quantity: number }
  | { kind: 'restock'; quantity: number };

export type DemoFlow = { shop: DemoShop; direction: 'up' | 'down' };

// Satu keadaan lengkap peragaan. Komponen hanya berpindah dari satu keadaan
// ke keadaan berikutnya, jadi tidak ada perhitungan yang berjalan di layar.
export type DemoFrame = {
  central: number;
  stock: Record<DemoShop, number>;
  status: Record<DemoShop, SyncStatus>;
  // Pesanan yang baru masuk, ditampilkan sebagai tanda di kartu tokonya.
  order: { shop: DemoShop; quantity: number } | null;
  // Aliran di garis penghubung: "up" toko ke UIST, "down" UIST ke toko.
  flows: DemoFlow[];
  note: string;
  holdMs: number;
};

const START = 24;

// Jumlah perubahan di daftar ini nol, jadi peragaan kembali ke 24 lalu bisa
// diulang tanpa lompatan.
const EVENTS: DemoEvent[] = [
  { kind: 'order', shop: 'shopee', quantity: 1 },
  { kind: 'order', shop: 'tokopedia', quantity: 2 },
  { kind: 'order', shop: 'shopee', quantity: 1 },
  { kind: 'restock', quantity: 4 },
];

const ALL_SYNCED: DemoFrame['status'] = { shopee: 'synced', tokopedia: 'synced' };

// Keadaan diam: tampil pertama kali, dan satu-satunya yang tampil kalau
// gerak dikurangi.
export const IDLE_FRAME: DemoFrame = {
  central: START,
  stock: { shopee: START, tokopedia: START },
  status: ALL_SYNCED,
  order: null,
  flows: [],
  note: 'Stok sama di dua toko',
  holdMs: 1400,
};

function buildFrames(): DemoFrame[] {
  let central = START;
  const stock: DemoFrame['stock'] = { shopee: START, tokopedia: START };
  const frames: DemoFrame[] = [];

  const push = (frame: Omit<DemoFrame, 'central' | 'stock'>) => {
    frames.push({ ...frame, central, stock: { ...stock } });
  };

  for (const event of EVENTS) {
    if (event.kind === 'restock') {
      const note = `Stok masuk +${event.quantity}`;
      central += event.quantity;
      push({
        status: { shopee: 'pending', tokopedia: 'pending' },
        order: null,
        flows: [
          { shop: 'shopee', direction: 'down' },
          { shop: 'tokopedia', direction: 'down' },
        ],
        note,
        holdMs: 800,
      });
      stock.shopee += event.quantity;
      stock.tokopedia += event.quantity;
      push({ status: ALL_SYNCED, order: null, flows: [], note, holdMs: 2600 });
      continue;
    }

    const { shop, quantity } = event;
    const other: DemoShop = shop === 'shopee' ? 'tokopedia' : 'shopee';
    const note = `Pesanan dari ${DEMO_SHOPS[shop]}`;
    const order = { shop, quantity };

    // 1. Toko menerima pesanan dan mengurangi stoknya sendiri.
    stock[shop] -= quantity;
    push({
      status: { ...ALL_SYNCED, [other]: 'pending' },
      order,
      flows: [{ shop, direction: 'up' }],
      note,
      holdMs: 800,
    });

    // 2. UIST mengurangi stok induk, lalu mengirimnya ke toko lain.
    central -= quantity;
    push({
      status: { ...ALL_SYNCED, [other]: 'pending' },
      order,
      flows: [{ shop: other, direction: 'down' }],
      note,
      holdMs: 800,
    });

    // 3. Toko lain sudah menerima angka baru.
    stock[other] -= quantity;
    push({ status: ALL_SYNCED, order: null, flows: [], note, holdMs: 2200 });
  }

  return frames;
}

export const DEMO_FRAMES: DemoFrame[] = [IDLE_FRAME, ...buildFrames()];
