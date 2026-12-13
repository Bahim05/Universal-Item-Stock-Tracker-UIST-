import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx';
import { useInView } from '../../lib/use-in-view';
import { usePrefersReducedMotion } from '../../lib/use-reduced-motion';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

// Rekaman layar asli akun demo. Sampulnya bingkai dari video yang sama.
const CLIPS = [
  {
    name: 'dasbor',
    title: 'Dasbor',
    text: 'Pesanan yang masuk langsung mengubah angka dan grafik',
  },
  { name: 'produk', title: 'Produk', text: 'Cari produk dan tambah yang baru dari satu halaman' },
  {
    name: 'riwayat',
    title: 'Riwayat stok',
    text: 'Setiap perubahan tercatat, termasuk pesanan dari toko',
  },
  {
    name: 'marketplace',
    title: 'Marketplace',
    text: 'Saran tautan dari SKU, dengan peringatan sebelum menautkan',
  },
] as const;

type Clip = (typeof CLIPS)[number];

export function GallerySection() {
  const [active, setActive] = useState(0);
  // null berarti otomatis: main saat terlihat, diam saat reduce motion.
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null);
  const reduceMotion = usePrefersReducedMotion();
  const [frame, inView] = useInView<HTMLDivElement>({ rootMargin: '0px 0px -15% 0px' });
  const progress = useRef<HTMLSpanElement>(null);
  const playing = choice ? choice === 'play' : !reduceMotion;
  const clip = CLIPS[active] ?? CLIPS[0];

  return (
    <section
      id="tampilan"
      aria-labelledby="tampilan-judul"
      className={cx(SECTION, 'bg-cream-ledger')}
    >
      <Reveal className={cx(CONTAINER, 'flex flex-col items-center gap-8')}>
        <SectionHeading
          id="tampilan-judul"
          tone="cream"
          title="Penasaran dengan"
          accent="aplikasinya?"
          align="center"
        />
        <div
          role="tablist"
          aria-label="Halaman aplikasi"
          className="flex flex-wrap justify-center gap-x-4 border-b border-green-950/15 sm:gap-x-8"
        >
          {CLIPS.map((item, index) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              id={`tab-${item.name}`}
              aria-selected={index === active}
              aria-controls="panel-galeri"
              onClick={() => setActive(index)}
              className={cx(
                'relative h-12 px-1 text-small font-semibold whitespace-nowrap transition-colors duration-150 sm:text-body',
                index === active ? 'text-green-950' : 'text-ink-500 hover:text-green-950',
              )}
            >
              {item.title}
              {/* Garis bawah terisi selama videonya berjalan. */}
              {index === active && (
                <span
                  ref={progress}
                  aria-hidden
                  className="absolute inset-x-0 -bottom-px h-[3px] origin-left bg-green-700"
                  style={{ transform: 'scaleX(0)' }}
                />
              )}
            </button>
          ))}
        </div>

        <div
          ref={frame}
          id="panel-galeri"
          role="tabpanel"
          aria-labelledby={`tab-${clip.name}`}
          className="relative aspect-16/10 w-full max-w-[1080px] overflow-hidden rounded bg-paper shadow-overlay"
        >
          {/* key: ganti halaman memasang elemen video baru. */}
          <ClipVideo
            key={clip.name}
            clip={clip}
            play={inView && playing}
            onProgress={(ratio) => {
              if (progress.current) progress.current.style.transform = `scaleX(${ratio})`;
            }}
            // Selesai satu video, lanjut ke halaman berikutnya.
            onEnded={() => setActive((current) => (current + 1) % CLIPS.length)}
          />
          <button
            type="button"
            onClick={() => setChoice(playing ? 'pause' : 'play')}
            aria-label={playing ? 'Jeda video' : 'Putar video'}
            className="absolute right-3 bottom-3 inline-flex size-11 items-center justify-center rounded-full bg-green-950/80 text-white shadow-overlay transition-colors duration-150 hover:bg-green-950"
          >
            {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
          </button>
        </div>
        <p className="text-center text-small text-ink-600">{clip.text}</p>
      </Reveal>
    </section>
  );
}

type ClipVideoProps = {
  clip: Clip;
  play: boolean;
  onProgress: (ratio: number) => void;
  onEnded: () => void;
};

function ClipVideo({ clip, play, onProgress, onEnded }: ClipVideoProps) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    // play() bisa ditolak browser; sampulnya tetap tampil.
    if (play) element.play().catch(() => {});
    else element.pause();
  }, [play]);

  return (
    <video
      ref={video}
      src={`/landing/app-${clip.name}.mp4`}
      poster={`/landing/app-${clip.name}.webp`}
      width={1280}
      height={800}
      muted
      playsInline
      preload="metadata"
      aria-label={`Rekaman halaman ${clip.title}. ${clip.text}`}
      onTimeUpdate={(event) => {
        const { currentTime, duration } = event.currentTarget;
        if (duration) onProgress(currentTime / duration);
      }}
      onEnded={onEnded}
      className="size-full object-cover"
    />
  );
}
