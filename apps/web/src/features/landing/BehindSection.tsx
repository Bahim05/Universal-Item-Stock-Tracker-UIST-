import { Ban, type LucideIcon, PackageCheck, ShoppingBag, Store, Webhook } from 'lucide-react';
import { StockNumber } from '../../components/StockNumber';
import { cx } from '../../lib/cx';
import { useLive } from '../../lib/use-live';
import { useSteps } from '../../lib/use-steps';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

const NODES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: ShoppingBag, title: 'Pesanan masuk', text: 'Pembeli memesan di salah satu toko' },
  { icon: Webhook, title: 'Webhook', text: 'Marketplace memberi tahu UIST secara otomatis' },
  { icon: PackageCheck, title: 'Stok UIST', text: 'Stok induk dikurangi dan dicatat di riwayat' },
  { icon: Store, title: 'Toko lain', text: 'Angka baru dikirim ke toko yang lain' },
];

// Satu pesanan melewati keempat tahap, lalu kiriman yang sama datang lagi dan
// berhenti di tahap webhook (idempotency).
const TIMELINE = [
  { at: 0, duplicate: false },
  { at: 1, duplicate: false },
  { at: 2, duplicate: false },
  { at: 3, duplicate: false },
  { at: 0, duplicate: true },
  { at: 1, duplicate: true },
] as const;
const TIMELINE_MS = [900, 900, 900, 1700, 900, 2400] as const;
const START = 24;

export function BehindSection() {
  const [ref, running] = useLive<HTMLDivElement>();
  const step = useSteps(TIMELINE_MS, running);
  const round = Math.floor(step / TIMELINE.length);
  const frame = TIMELINE[step % TIMELINE.length] ?? TIMELINE[0];
  const before = START - (round % 10);
  const stock = frame.duplicate || frame.at >= 2 ? before - 1 : before;
  const rejected = frame.duplicate && frame.at === 1;
  // key baru membuat paket muncul di awal, bukan meluncur mundur.
  const packetKey = `${round}-${frame.duplicate}`;

  return (
    <section aria-labelledby="balik-judul" className={cx(SECTION, 'bg-ledger text-white')}>
      <SectionDivider shape="slant" className="text-cream-100" />
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading
          id="balik-judul"
          tone="dark"
          align="center"
          title="Satu pesanan melalui"
          accent="empat tahap"
          description={[
            'Prosesnya hanya dalam hitungan detik',
            'Kalau marketplace mengirim pemberitahuan yang sama dua kali, stok tetap hanya berkurang sekali',
          ]}
        />

        <div ref={ref} className="flex flex-col gap-8">
          <div className="relative">
            {/* Lintasan paket di belakang ikon: mendatar di layar lebar, tegak
                di layar kecil. */}
            <span
              aria-hidden
              className="absolute top-10 right-[12.5%] left-[12.5%] hidden h-0.5 bg-white/20 lg:block"
            />
            <span
              aria-hidden
              className="absolute top-10 bottom-10 left-10 w-0.5 bg-white/20 lg:hidden"
            />
            {running && (
              <>
                <span
                  key={`x-${packetKey}`}
                  aria-hidden
                  className="pointer-events-none absolute top-10 left-[12.5%] hidden w-3/4 transition-[translate] duration-700 ease-standard lg:block"
                  style={{ translate: `${(frame.at / 3) * 100}% 0` }}
                >
                  <Packet duplicate={frame.duplicate} />
                </span>
                <span
                  key={`y-${packetKey}`}
                  aria-hidden
                  className="pointer-events-none absolute top-10 bottom-10 left-10 transition-[translate] duration-700 ease-standard lg:hidden"
                  style={{ translate: `0 ${(frame.at / 3) * 100}%` }}
                >
                  <Packet duplicate={frame.duplicate} />
                </span>
              </>
            )}

            <ol className="relative grid gap-4 lg:grid-cols-4 lg:gap-6">
              {NODES.map(({ icon: Icon, title, text }, index) => {
                const active = running && frame.at === index;
                return (
                  <li
                    key={title}
                    className="relative flex items-center gap-4 lg:flex-col lg:text-center"
                  >
                    <span
                      className={cx(
                        'relative flex size-20 shrink-0 items-center justify-center rounded border-2 transition-[background-color,border-color,scale,color] duration-300',
                        active
                          ? 'scale-110 border-sun-300 bg-sun-300 text-green-950'
                          : 'border-white/20 bg-green-800 text-aqua-300',
                      )}
                    >
                      <Icon size={32} strokeWidth={1.7} aria-hidden />
                    </span>
                    <div className="flex flex-col gap-1 lg:items-center">
                      <h3 className="text-title font-semibold">{title}</h3>
                      <p className="max-w-[24ch] text-small text-pretty text-ink-on-dark">{text}</p>
                    </div>
                    {index === 1 && rejected && (
                      <span className="absolute -top-4 right-0 flex items-center gap-1.5 rounded-full bg-sun-300 px-3 py-1 text-caption font-semibold text-green-950 motion-ok:animate-pop lg:right-auto">
                        <Ban size={14} aria-hidden />
                        Sudah dicatat, dilewati
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Angka stok di tengah tanpa kotak. Warna tanda perubahan dibuat
              terang karena latarnya pinus tua. */}
          <div className="flex flex-col items-center gap-3 pt-4 text-center [--color-danger-soft:rgb(255_155_143/0.18)] [--color-danger:var(--color-danger-on-dark)] [--color-success-soft:rgb(198_231_96/0.18)] [--color-success:var(--color-lime-300)]">
            <p className="text-title font-semibold text-ink-on-dark">Stok UIST</p>
            <StockNumber value={stock} deltaSide="left" className="text-[6rem] leading-none" />
            <p className="text-small text-ink-on-dark">
              {frame.duplicate ? 'Kiriman ganda, tidak berubah' : 'Berkurang satu kali per pesanan'}
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

// Titik yang berjalan di lintasan. Versi kiriman ganda berwarna koral.
function Packet({ duplicate }: { duplicate: boolean }) {
  return (
    <span
      className={cx(
        'absolute -top-2.5 -left-2.5 size-5 rounded-full border-4 border-green-900',
        duplicate ? 'bg-coral-500' : 'bg-sun-300',
      )}
    />
  );
}
