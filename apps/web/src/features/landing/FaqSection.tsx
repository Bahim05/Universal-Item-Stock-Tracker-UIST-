import { MessageCircleQuestion, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { cx } from '../../lib/cx';
import { CONTAINER, SECTION } from './layout';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

const QUESTIONS = [
  {
    q: 'Apakah sudah terhubung ke Shopee dan Tokopedia asli?',
    a: 'Belum. Di prototype ini keduanya disimulasikan, jadi kamu bisa mencoba seluruh alurnya tanpa toko sungguhan.',
  },
  {
    q: 'Apa itu oversell?',
    a: 'Barang sudah habis, tetapi masih bisa dipesan di toko lain karena stoknya belum diperbarui.',
  },
  {
    q: 'Apakah gratis?',
    a: 'Ada paket Gratis untuk 10 produk tertaut dan 2 toko, dengan riwayat stok 7 hari.',
  },
  {
    q: 'Bisa dipakai di HP?',
    a: 'Bisa. Buka lewat browser HP, tampilannya menyesuaikan layar.',
  },
  {
    q: 'Bagaimana kalau pengiriman stok ke toko gagal?',
    a: 'UIST menandainya gagal sinkron di Dasbor dan detail produk, lalu kamu bisa menekan Coba lagi.',
  },
  {
    q: 'Kalau ganti paket, data saya hilang?',
    a: 'Tidak. Riwayat di luar batas paket hanya disembunyikan, dan tautan yang sudah ada tetap disinkronkan.',
  },
];

export function FaqSection({ signedIn }: { signedIn: boolean }) {
  // Satu jawaban terbuka pada satu waktu.
  const [open, setOpen] = useState<number>(0);
  const id = useId();

  return (
    <section id="faq" aria-labelledby="faq-judul" className={cx(SECTION, 'bg-mist-50')}>
      <Reveal className={cx(CONTAINER, 'flex flex-col gap-12')}>
        <SectionHeading id="faq-judul" title="Masih ada" accent="pertanyaan?" />
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <ul className="flex flex-col gap-3">
            {QUESTIONS.map((item, index) => {
              const isOpen = open === index;
              const buttonId = `${id}-tanya-${index}`;
              const panelId = `${id}-jawab-${index}`;
              return (
                <li
                  key={item.q}
                  className={cx(
                    'rounded-md border transition-colors duration-200',
                    isOpen ? 'border-green-900 bg-green-900 text-white' : 'border-line bg-paper',
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? -1 : index)}
                      className={cx(
                        'flex w-full items-center justify-between gap-4 rounded-md p-5 text-left font-medium',
                        isOpen && 'focus-visible:outline-green-300',
                      )}
                    >
                      {item.q}
                      <Plus
                        size={20}
                        aria-hidden
                        className={cx(
                          'shrink-0 transition-[rotate] duration-240',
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
                      <p className="px-5 pb-5 text-small text-pretty text-ink-on-dark">{item.a}</p>
                    </div>
                  </section>
                </li>
              );
            })}
          </ul>

          <aside className="flex flex-col items-start gap-4 rounded-lg bg-ledger p-8 text-white">
            <MessageCircleQuestion
              size={40}
              strokeWidth={1.5}
              aria-hidden
              className="text-green-300"
            />
            <p className="text-card-title font-semibold">Paling jelas kalau dicoba sendiri.</p>
            <p className="text-small text-ink-on-dark">
              Buat akun, hubungkan toko simulasi, lalu buat pesanan dan lihat stoknya berubah.
            </p>
            <Link
              to={signedIn ? '/dasbor' : '/daftar'}
              className={buttonClassName('inverse', 'md', 'mt-2 focus-visible:outline-green-300')}
            >
              {signedIn ? 'Buka Dasbor' : 'Coba gratis'}
            </Link>
          </aside>
        </div>
      </Reveal>
    </section>
  );
}
