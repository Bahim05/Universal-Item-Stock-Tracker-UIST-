import { Plus } from 'lucide-react';
import { type CSSProperties, useId, useState } from 'react';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionDivider } from './SectionDivider';
import { SectionHeading } from './SectionHeading';

const QUESTIONS = [
  {
    q: 'Apakah sudah terhubung ke Shopee dan Tokopedia asli?',
    a: 'Belum, di prototype ini keduanya disimulasikan, jadi kamu bisa mencoba seluruh alurnya tanpa toko sungguhan',
  },
  {
    q: 'Apa itu oversell?',
    a: 'Produk sudah habis, tetapi masih bisa dipesan di toko lain karena stoknya belum diperbarui',
  },
  {
    q: 'Apakah gratis?',
    a: 'Ada paket Gratis untuk 10 produk tertaut dan 2 toko, dengan riwayat stok 7 hari',
  },
  {
    q: 'Bisa dipakai di HP?',
    a: 'Bisa, pantau dan atur stok dari HP kapan saja, tanpa perlu instal aplikasi',
  },
  {
    q: 'Bagaimana kalau pengiriman stok ke toko gagal?',
    a: 'UIST menandainya gagal sinkron di Dasbor dan detail produk, lalu kamu bisa menekan Coba lagi',
  },
  {
    q: 'Bagaimana kalau pesanan dibatalkan?',
    a: 'Stok yang tertahan pesanan itu dikembalikan, lalu angka barunya dikirim ke toko lain',
  },
  {
    q: 'Bagaimana kalau pemberitahuan pesanan terkirim dua kali?',
    a: 'Stok hanya berkurang sekali karena tiap pemberitahuan punya ID, dan ID yang sudah dicatat dilewati',
  },
  {
    q: 'Produk yang terjual di luar marketplace bagaimana?',
    a: 'Catat sebagai stok keluar di UIST, lalu angka barunya dikirim ke semua toko',
  },
  {
    q: 'Apakah data saya bisa dilihat pengguna lain?',
    a: 'Tidak, tiap akun hanya bisa melihat produk, stok, dan riwayatnya sendiri',
  },
  {
    q: 'Kalau ganti paket, data saya hilang?',
    a: 'Tidak, riwayat di luar batas paket hanya disembunyikan, dan tautan yang sudah ada tetap disinkronkan',
  },
];

export function FaqSection() {
  // Satu jawaban terbuka pada satu waktu.
  const [open, setOpen] = useState<number>(0);
  const id = useId();

  return (
    <section id="faq" aria-labelledby="faq-judul" className={cx(SECTION, 'bg-mint-dots')}>
      <SectionDivider shape="wave" className="text-cream-100" />
      {/* Judul di kiri (ikut menempel saat digulir), pertanyaan di kanan. */}
      <Reveal
        effect="none"
        className={cx(
          CONTAINER,
          'grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16',
        )}
      >
        <div className="reveal-item lg:sticky lg:top-28">
          <SectionHeading id="faq-judul" title="Masih ada" accent="pertanyaan?" />
        </div>
        <ul className="border-t border-green-950/15">
          {QUESTIONS.map((item, index) => {
            const isOpen = open === index;
            const buttonId = `${id}-tanya-${index}`;
            const panelId = `${id}-jawab-${index}`;
            return (
              <li
                key={item.q}
                className="reveal-item border-b border-green-950/15"
                // Cukup enam giliran pertama, sisanya muncul bersamaan.
                style={{ '--i': Math.min(index, 5) } as CSSProperties}
              >
                <div
                  className={cx(
                    'transition-[background-color] duration-300',
                    isOpen && 'bg-linear-to-r from-paper/90 to-paper/30',
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? -1 : index)}
                      className="group flex w-full items-center justify-between gap-4 px-3 py-5 text-left font-medium"
                    >
                      <span className="motion-ok:transition-[translate] motion-ok:duration-200 motion-ok:group-hover:translate-x-1">
                        {item.q}
                      </span>
                      <Plus
                        size={20}
                        aria-hidden
                        className={cx(
                          'shrink-0 text-green-700 transition-[rotate] duration-240',
                          isOpen && 'rotate-45',
                        )}
                      />
                    </button>
                  </h3>
                  {/* Tinggi 0fr ke 1fr: cara CSS menganimasikan tinggi "auto". */}
                  <section
                    id={panelId}
                    aria-labelledby={buttonId}
                    inert={!isOpen}
                    className={cx(
                      'grid ease-standard motion-ok:transition-[grid-template-rows] motion-ok:duration-240',
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="px-3 pb-5 text-small text-pretty text-ink-600">{item.a}</p>
                    </div>
                  </section>
                </div>
              </li>
            );
          })}
        </ul>
      </Reveal>
    </section>
  );
}
