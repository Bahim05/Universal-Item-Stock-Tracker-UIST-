import { ArrowUpRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

// Tangkapan layar asli dari akun demo, bukan gambar tiruan.
const SHOTS = [
  { src: '/landing/app-dasbor.webp', title: 'Dasbor', text: 'Penjualan dan stok hari ini' },
  { src: '/landing/app-produk.webp', title: 'Produk', text: 'Stok induk tiap barang' },
  { src: '/landing/app-riwayat.webp', title: 'Riwayat stok', text: 'Semua perubahan tercatat' },
  { src: '/landing/app-marketplace.webp', title: 'Marketplace', text: 'Toko yang terhubung' },
];

type Shot = (typeof SHOTS)[number];

export function GallerySection() {
  const [active, setActive] = useState<Shot | null>(null);

  return (
    <section id="tampilan" aria-labelledby="tampilan-judul" className={cx(SECTION, 'bg-paper')}>
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading
          id="tampilan-judul"
          title="Lihat tampilan"
          accent="aplikasinya."
          align="center"
        />
        <ul className="grid gap-5 md:grid-cols-2 lg:gap-8">
          {SHOTS.map((shot) => (
            <li key={shot.src}>
              <button
                type="button"
                onClick={() => setActive(shot)}
                aria-label={`Perbesar tangkapan layar ${shot.title}`}
                className="group flex w-full flex-col overflow-hidden rounded-lg border border-line bg-paper text-left shadow-card duration-300 motion-ok:transition-shadow hover:shadow-overlay"
              >
                <span className="block aspect-16/10 w-full overflow-hidden border-b border-line bg-mist-50">
                  <img
                    src={shot.src}
                    alt=""
                    width={1440}
                    height={900}
                    loading="lazy"
                    className="size-full object-cover object-top motion-ok:transition-[scale] motion-ok:duration-300 motion-ok:group-hover:scale-[1.02]"
                  />
                </span>
                <span className="flex items-center justify-between gap-4 p-5">
                  <span className="flex flex-col">
                    <span className="text-card-title font-semibold">{shot.title}</span>
                    <span className="text-small text-ink-500">{shot.text}</span>
                  </span>
                  <span
                    aria-hidden
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700 transition-colors duration-300 group-hover:bg-green-700 group-hover:text-white"
                  >
                    <ArrowUpRight size={20} />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Reveal>
      <Lightbox shot={active} onClose={() => setActive(null)} />
    </section>
  );
}

// <dialog> bawaan browser: fokus terkunci di dalamnya dan tombol Esc menutup.
function Lightbox({ shot, onClose }: { shot: Shot | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (shot && !dialog.open) dialog.showModal();
    if (!shot && dialog.open) dialog.close();
  }, [shot]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={shot ? `Tangkapan layar ${shot.title}` : undefined}
      className="m-auto w-[min(1200px,calc(100vw-24px))] rounded-lg bg-paper p-2 backdrop:bg-green-950/85"
    >
      {shot && (
        <figure className="flex flex-col gap-2">
          <img src={shot.src} alt={`Halaman ${shot.title} di UIST`} className="w-full rounded-md" />
          <figcaption className="flex items-center justify-between gap-4 pl-2">
            <span className="text-small text-ink-600">
              {shot.title}: {shot.text}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="inline-flex size-11 items-center justify-center rounded-full text-ink-600 hover:bg-green-100"
            >
              <X size={20} aria-hidden />
            </button>
          </figcaption>
        </figure>
      )}
    </dialog>
  );
}
