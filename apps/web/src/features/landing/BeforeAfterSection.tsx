import { Ban, Check, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StockNumber, stockLevel } from '../../components/StockNumber';
import { cx } from '../../lib/cx';
import { useInView, WELL_IN_VIEW } from '../../lib/use-in-view';
import { usePrefersReducedMotion } from '../../lib/use-reduced-motion';
import { CONTAINER, SECTION } from './layout';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

type Mode = 'tanpa' | 'pakai';

type Scene = {
  label: string;
  caption: string;
  shopee: number;
  tokopedia: number;
  buyerA: string;
  buyerB: string;
  // Angka Tokopedia masih ketinggalan.
  stale?: boolean;
  stamp?: { label: string; bad: boolean };
};

const START: Scene = {
  label: 'Stok tinggal 1',
  caption: 'Satu kaos terakhir dipajang di dua toko',
  shopee: 1,
  tokopedia: 1,
  buyerA: 'Melihat kaosnya',
  buyerB: 'Melihat kaosnya',
};

// Cerita yang sama dengan dua akhir: satu kaos terakhir, dua pembeli.
const STORIES: Record<Mode, { name: string; scenes: Scene[] }> = {
  tanpa: {
    name: 'Tanpa UIST',
    scenes: [
      START,
      {
        label: 'Laku di Shopee',
        caption: 'Tokopedia belum sempat kamu ubah, jadi masih menawarkan 1',
        shopee: 0,
        tokopedia: 1,
        buyerA: 'Pesanan diterima',
        buyerB: 'Masih melihat stok 1',
        stale: true,
      },
      {
        label: 'Dipesan lagi di Tokopedia',
        caption: 'Kaosnya sudah tidak ada, pesanan dibatalkan dan toko bisa kena penalti',
        shopee: 0,
        tokopedia: 0,
        buyerA: 'Pesanan diterima',
        buyerB: 'Pesanannya dibatalkan',
        stamp: { label: 'Dibatalkan', bad: true },
      },
    ],
  },
  pakai: {
    name: 'Pakai UIST',
    scenes: [
      START,
      {
        label: 'Laku di Shopee',
        caption: 'UIST langsung mengubah stok di Tokopedia juga',
        shopee: 0,
        tokopedia: 0,
        buyerA: 'Pesanan diterima',
        buyerB: 'Langsung melihat habis',
      },
      {
        label: 'Tokopedia sudah habis',
        caption: 'Tidak ada pesanan kedua, jadi tidak ada yang dibatalkan',
        shopee: 0,
        tokopedia: 0,
        buyerA: 'Pesanan diterima',
        buyerB: 'Tidak bisa memesan',
        stamp: { label: 'Aman', bad: false },
      },
    ],
  },
};

const MODES: Mode[] = ['tanpa', 'pakai'];
// Lama tiap adegan. Sengaja cepat supaya capnya sudah muncul sebelum orang
// menggulir lewat. Adegan terakhir lebih lama supaya sempat dibaca.
const SCENE_MS = [1000, 1500, 2800];
const LAST = SCENE_MS.length - 1;

export function BeforeAfterSection() {
  const reduceMotion = usePrefersReducedMotion();
  // Yang diamati panggungnya, bukan judulnya, jadi cerita mulai saat terlihat.
  const [stageRef, inView] = useInView<HTMLDivElement>({ rootMargin: WELL_IN_VIEW });
  const [paused, setPaused] = useState(false);
  // Dengan reduce motion, langsung tampilkan akhir ceritanya.
  const [position, setPosition] = useState<{ mode: Mode; scene: number }>(() => ({
    mode: 'tanpa',
    scene: reduceMotion ? LAST : 0,
  }));
  const running = inView && !paused && !reduceMotion;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      // Habis satu cerita, lanjut ke cerita yang lain.
      setPosition(({ mode, scene }) =>
        scene < LAST
          ? { mode, scene: scene + 1 }
          : { mode: mode === 'tanpa' ? 'pakai' : 'tanpa', scene: 0 },
      );
    }, SCENE_MS[position.scene]);
    return () => window.clearTimeout(timer);
  }, [running, position]);

  const story = STORIES[position.mode];
  const scene = story.scenes[position.scene] ?? START;
  const soldOut = scene.shopee === 0 && scene.tokopedia === 0;

  return (
    <section aria-labelledby="cerita-judul" className={cx(SECTION, 'bg-ledger text-white')}>
      <SectionDivider shape="wave" className="text-cream-100" />
      <div className={cx(CONTAINER, 'flex flex-col items-center gap-8')}>
        <SectionHeading
          id="cerita-judul"
          tone="dark"
          align="center"
          title="Dua pembeli,"
          accent="hanya satu yang tersisa"
          description="Ceritanya sama, akhirnya berbeda"
        />

        <div
          role="tablist"
          aria-label="Pilih cerita"
          className="flex gap-8 border-b border-white/15"
        >
          {MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              id={`cerita-${mode}`}
              aria-selected={position.mode === mode}
              aria-controls="panggung-cerita"
              onClick={() => setPosition({ mode, scene: reduceMotion ? LAST : 0 })}
              className={cx(
                'h-12 border-b-[3px] px-1 font-semibold transition-colors duration-150 focus-visible:outline-green-300',
                position.mode === mode
                  ? 'border-lime-300 text-white'
                  : 'border-transparent text-ink-on-dark hover:text-white',
              )}
            >
              {STORIES[mode].name}
            </button>
          ))}
        </div>

        {/* Warna angka dan tandanya dibuat terang karena latarnya pinus tua. */}
        <div
          ref={stageRef}
          id="panggung-cerita"
          role="tabpanel"
          aria-labelledby={`cerita-${position.mode}`}
          className="grid w-full max-w-[980px] grid-cols-2 items-center gap-x-4 gap-y-6 [--color-danger-soft:rgb(255_155_143/0.18)] [--color-danger:var(--color-danger-on-dark)] [--color-success-soft:rgb(198_231_96/0.18)] [--color-success:var(--color-lime-300)] lg:grid-cols-[1fr_380px_1fr]"
        >
          <div className="relative col-span-2 flex h-72 items-center justify-center lg:order-2 lg:col-span-1 lg:h-96">
            <span
              aria-hidden
              className="absolute inset-0 bg-[radial-gradient(closest-side,rgb(134_227_212/0.35),transparent)]"
            />
            <img
              src="/products/kaos-hitam.png"
              alt="Kaos polos hitam ukuran M"
              className={cx(
                'relative h-full object-contain drop-shadow-[0_28px_36px_rgb(0_0_0/0.5)] transition-opacity duration-500',
                soldOut && 'opacity-45',
              )}
            />
            {scene.stamp && (
              <span
                key={`${position.mode}-${position.scene}`}
                className={cx(
                  'absolute flex -rotate-12 items-center gap-2 rounded border-[3px] bg-green-900/85 px-4 py-2 text-heading font-semibold tracking-wider uppercase motion-ok:animate-stamp',
                  scene.stamp.bad
                    ? 'border-danger-on-dark text-danger-on-dark'
                    : 'border-lime-300 text-lime-300',
                )}
              >
                {scene.stamp.bad ? <Ban size={24} aria-hidden /> : <Check size={24} aria-hidden />}
                {scene.stamp.label}
              </span>
            )}
          </div>
          <Buyer
            name="Pembeli A"
            shop="Shopee"
            ring="border-chart-1"
            stock={scene.shopee}
            note={scene.buyerA}
            className="lg:order-1"
          />
          <Buyer
            name="Pembeli B"
            shop="Tokopedia"
            ring="border-chart-2"
            stock={scene.tokopedia}
            note={scene.buyerB}
            stale={scene.stale}
            bad={scene.stamp?.bad}
            className="lg:order-3"
          />
        </div>

        <ol className="relative grid w-full max-w-[860px] grid-cols-3">
          {/* Garis waktu: terisi sampai adegan yang sedang tampil. */}
          <span aria-hidden className="absolute top-[7px] right-[16.7%] left-[16.7%] h-[3px]">
            <span className="absolute inset-0 bg-white/15" />
            <span
              className="absolute inset-0 origin-left bg-lime-300 motion-ok:transition-[scale] motion-ok:duration-500"
              style={{ scale: `${position.scene / LAST} 1` }}
            />
          </span>
          {story.scenes.map((item, index) => (
            <li key={item.label} className="relative flex justify-center">
              <button
                type="button"
                onClick={() => setPosition((current) => ({ ...current, scene: index }))}
                aria-current={index === position.scene ? 'step' : undefined}
                className="flex flex-col items-center gap-3 rounded px-1 text-center text-caption focus-visible:outline-green-300 sm:text-small"
              >
                <span
                  aria-hidden
                  className={cx(
                    'size-[17px] rounded-full border-[3px] transition-colors duration-300',
                    index <= position.scene
                      ? 'border-lime-300 bg-lime-300'
                      : 'border-white/30 bg-green-900',
                  )}
                />
                <span
                  className={
                    index === position.scene ? 'font-semibold text-white' : 'text-ink-on-dark'
                  }
                >
                  {item.label}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <p
          key={`${position.mode}-${position.scene}`}
          className="min-h-12 max-w-[52ch] text-center text-body text-pretty text-ink-on-dark motion-ok:animate-rise"
        >
          {scene.caption}
        </p>

        {!reduceMotion && (
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? 'Putar cerita' : 'Jeda cerita'}
            className="-mt-4 inline-flex size-11 items-center justify-center rounded-full text-ink-on-dark transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-green-300"
          >
            {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          </button>
        )}
      </div>
    </section>
  );
}

type BuyerProps = {
  name: string;
  shop: string;
  ring: string;
  stock: number;
  note: string;
  stale?: boolean;
  bad?: boolean;
  className?: string;
};

// Pembeli di satu toko: stok yang ia lihat dan apa yang terjadi padanya.
function Buyer({ name, shop, ring, stock, note, stale, bad, className }: BuyerProps) {
  return (
    <div className={cx('flex flex-col items-center gap-2 text-center', className)}>
      <p className="text-title font-semibold">{name}</p>
      <p className="flex items-center gap-2 text-small text-ink-on-dark">
        <span aria-hidden className={cx('size-3 shrink-0 rounded-full border-[3px]', ring)} />
        {shop}
      </p>
      <StockNumber
        value={stock}
        level={stockLevel(stock, 0)}
        className="text-[5rem] leading-none lg:text-[7rem]"
      />
      <p
        className={cx(
          'text-small font-semibold text-pretty',
          stale && 'text-coral-300',
          bad && 'text-danger-on-dark',
        )}
      >
        {note}
        {stale && <span className="block font-normal">Belum diubah</span>}
      </p>
    </div>
  );
}
