import { ArrowLeft, ArrowRight, PackagePlus, RotateCcw, ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { cx } from '../../lib/cx';
import { usePrefersReducedMotion } from '../../lib/use-reduced-motion';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

type Shop = 'shopee' | 'tokopedia';
type Holder = Shop | 'uist';

const NAMES: Record<Shop, string> = { shopee: 'Shopee', tokopedia: 'Tokopedia' };
// Stok awal kecil supaya keadaan "habis" cepat tercapai dan terlihat.
const START: Record<Holder, number> = { uist: 5, shopee: 5, tokopedia: 5 };
const RESTOCK = 10;
// Jeda antarlangkah sinkron, sama seperti urutan aslinya: toko asal, UIST,
// lalu toko lain.
const STEP_MS = 550;

type Entry = { id: number; text: string };

/*
 * Pengunjung menekan tombol dan melihat stok berubah. Seluruhnya keadaan di
 * browser, tidak memanggil API. Tombol terkunci sampai satu rangkaian sinkron
 * selesai, jadi angkanya tidak bisa saling tabrak.
 */
export function TryItSection() {
  const reduceMotion = usePrefersReducedMotion();
  const [stock, setStock] = useState(START);
  const [waiting, setWaiting] = useState<Holder[]>([]);
  const [moving, setMoving] = useState<{ left?: 'in' | 'out'; right?: 'in' | 'out' }>({});
  const [log, setLog] = useState<Entry[]>([]);
  // Set yang sama sepanjang umur komponen, jadi bisa dibersihkan saat keluar.
  const timers = useRef(new Set<number>());
  const nextId = useRef(0);
  const busy = waiting.length > 0;

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) window.clearTimeout(timer);
    };
  }, []);

  const clearTimers = () => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current.clear();
  };

  const later = (step: number, action: () => void) => {
    timers.current.add(window.setTimeout(action, reduceMotion ? 0 : step * STEP_MS));
  };

  const addLog = (text: string) => {
    nextId.current += 1;
    const entry = { id: nextId.current, text };
    setLog((items) => [entry, ...items].slice(0, 3));
  };

  const finish = (text: string) => {
    setWaiting([]);
    setMoving({});
    addLog(text);
  };

  const order = (shop: Shop) => {
    if (busy || stock[shop] <= 0) return;
    const other: Shop = shop === 'shopee' ? 'tokopedia' : 'shopee';
    const after = stock.uist - 1;
    const isShopee = shop === 'shopee';

    setStock((s) => ({ ...s, [shop]: s[shop] - 1 }));
    setWaiting(['uist', other]);
    setMoving(isShopee ? { left: 'in' } : { right: 'in' });

    later(1, () => {
      setStock((s) => ({ ...s, uist: s.uist - 1 }));
      setWaiting([other]);
      setMoving(isShopee ? { right: 'out' } : { left: 'out' });
    });
    later(2, () => {
      setStock((s) => ({ ...s, [other]: s[other] - 1 }));
      finish(
        after === 0
          ? `Pesanan di ${NAMES[shop]}: stok habis di kedua toko`
          : `Pesanan di ${NAMES[shop]}: sisa ${after} di kedua toko`,
      );
    });
  };

  const restock = () => {
    if (busy) return;
    const after = stock.uist + RESTOCK;
    setStock((s) => ({ ...s, uist: s.uist + RESTOCK }));
    setWaiting(['shopee', 'tokopedia']);
    setMoving({ left: 'out', right: 'out' });
    later(1, () => {
      setStock((s) => ({ ...s, shopee: s.shopee + RESTOCK, tokopedia: s.tokopedia + RESTOCK }));
      finish(`Restok ${RESTOCK}: stok di kedua toko jadi ${after}`);
    });
  };

  const reset = () => {
    clearTimers();
    setStock(START);
    setWaiting([]);
    setMoving({});
    setLog([]);
  };

  return (
    <section
      id="coba"
      aria-labelledby="coba-judul"
      className={cx(SECTION, 'bg-aqua text-green-950')}
    >
      <SectionDivider shape="curve" className="text-mint-100" />
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading
          id="coba-judul"
          tone="aqua"
          align="center"
          title="Coba"
          accent="sendiri"
          description="Pesan dari salah satu toko atau catat restok, lalu lihat tiga angkanya ikut bergerak"
        />

        {/* Tanpa kotak: angka langsung di atas latar, dipisah garis. Warna
            tanda perubahan digelapkan supaya terbaca di atas aqua. */}
        <div className="mx-auto flex w-full max-w-[860px] flex-col [--color-danger:var(--color-danger-deep)] [--color-pending:var(--color-green-950)] [--color-success:var(--color-green-900)]">
          <div className="flex items-center justify-between gap-4 border-b border-green-950/20 pb-5">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/products/kaos-hitam.png"
                alt=""
                className="size-16 shrink-0 object-contain drop-shadow-lg sm:size-20"
              />
              <div className="min-w-0">
                <p className="truncate text-body font-semibold sm:text-title">Kaos Polos Hitam M</p>
                <p className="text-caption">Data contoh, hanya di browser kamu</p>
              </div>
            </div>
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-3 text-small font-medium transition-colors duration-150 hover:bg-white/40"
            >
              <RotateCcw size={16} aria-hidden />
              <span className="sr-only sm:not-sr-only">Mulai ulang</span>
            </button>
          </div>

          {/* Kotak angka setinggi sama di ketiga kolom, supaya nama toko dan
              statusnya sejajar. */}
          <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 py-8 sm:gap-3 sm:py-10">
            <ShopStock shop="shopee" value={stock.shopee} waiting={waiting.includes('shopee')} />
            <Arrow direction={moving.left} side="left" />
            <div className="flex flex-col items-center gap-2">
              <span className="text-small font-semibold">Stok UIST</span>
              <span className="flex h-16 items-center sm:h-24">
                <StockNumber
                  value={stock.uist}
                  level={stockLevel(stock.uist, 0)}
                  deltaSide="left"
                  className="text-[4rem] leading-none drop-shadow-sm sm:text-[6rem]"
                />
              </span>
              <span className="text-caption">
                {waiting.includes('uist') ? 'diperbarui' : 'stok induk'}
              </span>
            </div>
            <Arrow direction={moving.right} side="right" />
            <ShopStock
              shop="tokopedia"
              value={stock.tokopedia}
              waiting={waiting.includes('tokopedia')}
            />
          </div>

          <div className="grid gap-3 border-t border-green-950/20 pt-6 sm:grid-cols-3">
            <OrderButton shop="shopee" stock={stock.shopee} busy={busy} onClick={order} />
            <button
              type="button"
              onClick={restock}
              disabled={busy}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-linear-to-r from-lime-200 to-lime-300 px-3 font-medium whitespace-nowrap text-green-950 shadow-card transition-[opacity,transform,translate] duration-150 disabled:opacity-50 motion-ok:hover:-translate-y-0.5 motion-ok:active:scale-95 sm:text-small lg:text-body"
            >
              <PackagePlus size={18} aria-hidden />
              Restok +{RESTOCK}
            </button>
            <OrderButton shop="tokopedia" stock={stock.tokopedia} busy={busy} onClick={order} />
          </div>

          <ul aria-live="polite" className="mt-5 flex min-h-[4.5rem] flex-col items-center gap-1">
            {log.length === 0 && (
              <li className="text-small">Belum ada pesanan, tekan salah satu tombol</li>
            )}
            {log.map((entry, index) => (
              <li
                key={entry.id}
                className={cx(
                  'text-center text-small motion-ok:animate-row-in',
                  index === 0 ? 'font-semibold' : 'opacity-75',
                )}
              >
                {entry.text}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
      <SectionDivider shape="wave" position="bottom" className="text-cream-100" />
    </section>
  );
}

function ShopStock({ shop, value, waiting }: { shop: Shop; value: number; waiting: boolean }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <span className="flex items-center gap-1 text-[0.75rem] font-semibold sm:gap-1.5 sm:text-small">
        <span
          aria-hidden
          className={cx(
            'size-2 shrink-0 rounded-full border-2 sm:size-3 sm:border-[3px]',
            shop === 'shopee' ? 'border-chart-1' : 'border-chart-2',
          )}
        />
        {NAMES[shop]}
      </span>
      <span className="flex h-16 items-center sm:h-24">
        <StockNumber
          value={value}
          level={stockLevel(value, 0)}
          className="text-[2.25rem] leading-none sm:text-[3rem]"
        />
      </span>
      <span className="hidden sm:block">
        <SyncStatusLabel status={waiting ? 'pending' : 'synced'} />
      </span>
      <span className="text-caption sm:hidden">
        {waiting ? 'menunggu' : value === 0 ? 'habis' : 'sinkron'}
      </span>
    </div>
  );
}

// Panah di antara angka menyala saat data sedang lewat.
function Arrow({ direction, side }: { direction?: 'in' | 'out'; side: 'left' | 'right' }) {
  // "in": menuju UIST. Di sisi kiri artinya ke kanan, di sisi kanan ke kiri.
  const toRight = side === 'left' ? direction !== 'out' : direction === 'out';
  const Icon = toRight ? ArrowRight : ArrowLeft;
  return (
    <Icon
      size={22}
      aria-hidden
      className={cx(
        'shrink-0 transition-[color,scale,opacity] duration-200',
        direction ? 'scale-150 text-green-900 motion-ok:animate-pulse' : 'text-green-950/30',
      )}
    />
  );
}

function OrderButton({
  shop,
  stock,
  busy,
  onClick,
}: {
  shop: Shop;
  stock: number;
  busy: boolean;
  onClick: (shop: Shop) => void;
}) {
  const soldOut = stock <= 0;
  return (
    <button
      type="button"
      onClick={() => onClick(shop)}
      disabled={busy || soldOut}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-green-900 px-3 font-medium whitespace-nowrap text-white transition-[background-color,opacity,transform,translate] duration-150 hover:bg-green-800 disabled:opacity-50 motion-ok:hover:-translate-y-0.5 motion-ok:active:scale-95 sm:text-small lg:text-body"
    >
      <ShoppingBag size={18} aria-hidden />
      {soldOut ? `Habis di ${NAMES[shop]}` : `Pesan di ${NAMES[shop]}`}
    </button>
  );
}
