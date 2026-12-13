import { Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cx } from '../lib/cx';
import { useInView } from '../lib/use-in-view';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import { StockNumber } from './StockNumber';
import { SyncStatusLabel } from './SyncStatusLabel';
import {
  DEMO_FRAMES,
  DEMO_SHOPS,
  type DemoFlow,
  type DemoFrame,
  type DemoShop,
  IDLE_FRAME,
} from './sync-demo-frames';

const SHOP_ORDER: DemoShop[] = ['shopee', 'tokopedia'];

// Cincin warna toko, sama dengan legenda grafik di Dasbor.
const SHOP_RING: Record<DemoShop, string> = {
  shopee: 'border-chart-1',
  tokopedia: 'border-chart-2',
};

// Garis penghubung dari kartu UIST ke kartu tiap toko, digambar dalam kotak
// 520×56. Pusat kedua kolom ada di x=126 dan x=394.
const CONNECTOR_PATH: Record<DemoShop, string> = {
  shopee: 'M260 0 C260 30 126 26 126 56',
  tokopedia: 'M260 0 C260 30 394 26 394 56',
};

/*
 * Peragaan inti UIST: satu stok induk, dua toko. Pesanan mengurangi stok toko
 * itu, lalu stok induk, lalu stok toko lain ikut diperbarui. Datanya contoh
 * dan berjalan sendiri di browser, tidak memanggil API. Dipakai di halaman
 * Masuk dan landing page, di atas latar pinus tua.
 */
export function SyncDemo({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = usePrefersReducedMotion();
  // Tidak berjalan selama tidak terlihat di layar.
  const [rootRef, inView] = useInView<HTMLDivElement>();
  const running = !paused && !reduceMotion && inView;
  const frame = (reduceMotion ? undefined : DEMO_FRAMES[index]) ?? IDLE_FRAME;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % DEMO_FRAMES.length),
      frame.holdMs,
    );
    return () => window.clearTimeout(timer);
  }, [running, frame]);

  return (
    // @container: ukuran di dalamnya mengikuti lebar peragaan ini, bukan lebar
    // layar, karena dipakai di panel Masuk dan di landing page.
    <div ref={rootRef} className={cx('@container w-full max-w-[520px]', className)}>
      <p className="sr-only">
        Contoh cara kerja: stok Kaos Polos Hitam M sama di Shopee dan Tokopedia, dan ikut berubah di
        keduanya saat ada pesanan.
      </p>

      {/* Hanya ilustrasi: pembaca layar mendapat kalimat di atas. */}
      <div aria-hidden>
        <ProductCard frame={frame} />
        <Connectors flows={frame.flows} frameKey={index} />
        <div className="grid grid-cols-2 gap-4">
          {SHOP_ORDER.map((shop) => (
            <ShopCard key={shop} shop={shop} frame={frame} />
          ))}
        </div>
      </div>

      {/* Animasi yang berjalan sendiri harus bisa dihentikan. */}
      {!reduceMotion && (
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          // Hanya ikon di layar. Nama tombol tetap ada untuk pembaca layar.
          aria-label={paused ? 'Putar peragaan' : 'Jeda peragaan'}
          className="mt-2 -ml-3 inline-flex size-11 items-center justify-center rounded-full text-ink-on-dark transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-green-300"
        >
          {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
        </button>
      )}
    </div>
  );
}

function ProductCard({ frame }: { frame: DemoFrame }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-paper p-3 text-ink-900 shadow-overlay @sm:gap-4 @sm:p-5">
      <img
        src="/products/kaos-hitam.png"
        alt=""
        className="size-14 shrink-0 bg-mist-50 object-contain @sm:size-20"
      />
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold @sm:truncate @sm:text-title">Kaos Polos Hitam M</p>
        <p className="text-caption text-ink-500">KAOS-HTM-M</p>
        {/* key: keterangan baru muncul dengan animasi kecil. */}
        <p key={frame.note} className="mt-2 animate-pop text-caption font-medium text-green-700">
          {frame.note}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-caption text-ink-500">Stok UIST</p>
        <StockNumber
          value={frame.central}
          deltaSide="left"
          className="text-[2.5rem] leading-none @sm:text-[3.25rem]"
        />
      </div>
    </div>
  );
}

function ShopCard({ shop, frame }: { shop: DemoShop; frame: DemoFrame }) {
  const order = frame.order?.shop === shop ? frame.order : null;
  return (
    <div className="relative rounded-lg bg-paper p-3 text-ink-900 shadow-overlay @sm:p-4">
      {/* Di sudut luar, supaya tidak menutupi garis yang masuk di tengah. */}
      {order && (
        <span
          className={cx(
            'absolute -top-3 animate-pop rounded-full bg-green-300 px-3 py-1 text-caption font-semibold whitespace-nowrap text-green-950',
            shop === 'shopee' ? '-left-2' : '-right-2',
          )}
        >
          Pesanan −{order.quantity}
        </span>
      )}
      <p className="flex items-center gap-2 text-small font-semibold">
        <span className={cx('size-3 shrink-0 rounded-full border-[3px]', SHOP_RING[shop])} />
        {DEMO_SHOPS[shop]}
      </p>
      <p className="mt-3 text-caption text-ink-500">Stok di toko</p>
      <div className="flex flex-col items-start gap-1 @sm:flex-row @sm:flex-wrap @sm:items-end @sm:justify-between @sm:gap-x-3">
        <StockNumber value={frame.stock[shop]} className="text-stat" />
        <SyncStatusLabel status={frame.status[shop]} className="pb-1" />
      </div>
    </div>
  );
}

function Connectors({ flows, frameKey }: { flows: DemoFlow[]; frameKey: number }) {
  return (
    <svg aria-hidden viewBox="0 0 520 56" className="block w-full" focusable="false">
      {SHOP_ORDER.map((shop) => (
        <path
          key={shop}
          d={CONNECTOR_PATH[shop]}
          fill="none"
          strokeWidth="2"
          className="stroke-green-300/30"
        />
      ))}
      {flows.map(({ shop, direction }) => (
        // pathLength="1" membuat panjang garis dianggap 1, jadi potongan
        // bergerak diatur tanpa menghitung panjang sebenarnya.
        <path
          key={`${frameKey}-${shop}`}
          d={CONNECTOR_PATH[shop]}
          pathLength={1}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="0.22 2"
          className={cx(
            'animate-flow stroke-green-300',
            direction === 'up' && '[animation-direction:reverse]',
          )}
        />
      ))}
    </svg>
  );
}
