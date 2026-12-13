import { X } from 'lucide-react';
import { type AnimationEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { cx } from '../lib/cx';
import { IconButton } from './Button';

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  // Tombol di bagian bawah yang selalu terlihat, misalnya Batal dan Simpan.
  footer?: ReactNode;
};

/*
 * Panel samping di desktop, bottom sheet di HP (di bawah 768 px).
 *
 * Memakai <dialog> bawaan browser dengan showModal(). Browser sudah
 * mengurus hal yang sulit dibuat sendiri: fokus terkunci di dalam panel,
 * tombol Esc menutup, dan sisa halaman tidak bisa diklik.
 *
 * Animasi keluar butuh langkah tambahan: dialog baru ditutup setelah
 * animasinya selesai. Kalau langsung ditutup, panel hilang seketika.
 */
export function Sheet({ open, onClose, title, description, children, footer }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setClosing(false);
      dialog.showModal();
      // showModal() memfokuskan tombol Tutup, karena prop autoFocus milik
      // React tidak menjadi atribut HTML yang dikenali <dialog>. Fokus
      // dipindah ke kolom isian pertama supaya penjual bisa langsung
      // mengetik, dan Enter tidak menutup panel.
      dialog
        .querySelector<HTMLElement>(
          'form input:not([type="hidden"]):not([type="radio"]):not([type="file"]), form select, form textarea',
        )
        ?.focus();
    } else if (!open && dialog.open) {
      setClosing(true);
    }
  }, [open]);

  function handleAnimationEnd(event: AnimationEvent<HTMLDialogElement>) {
    // Abaikan animasi milik elemen di dalam panel, misalnya ikon berputar.
    if (event.target !== event.currentTarget) return;
    if (closing) {
      setClosing(false);
      dialogRef.current?.close();
    }
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: klik di latar gelap hanya pintasan mouse; padanan keyboardnya tombol Esc lewat onCancel.
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Esc dan klik di luar panel meminta induk menutup, supaya animasi
      // keluar tetap berjalan lewat prop open.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onAnimationEnd={handleAnimationEnd}
      className={cx(
        'm-0 flex-col bg-paper text-ink-900 shadow-overlay open:flex',
        'backdrop:bg-ink-900/40 backdrop:transition-opacity backdrop:duration-200 backdrop:starting:opacity-0',
        // HP: menempel di bawah, sudut atas membulat, tinggi maksimal 90%.
        'inset-x-0 top-auto bottom-0 max-h-[90dvh] w-full max-w-none rounded-t-xl',
        closing ? 'animate-sheet-out backdrop:opacity-0' : 'animate-sheet-in',
        // Desktop: menempel di kanan, setinggi layar.
        'md:inset-y-0 md:right-0 md:left-auto md:h-dvh md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-xl',
        closing ? 'md:animate-panel-out' : 'md:animate-panel-in',
      )}
    >
      <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" aria-hidden />
      <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 md:px-6 md:pt-6">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-title font-semibold">
            {title}
          </h2>
          {description && <p className="text-small text-ink-500">{description}</p>}
        </div>
        <IconButton icon={X} label="Tutup" onClick={onClose} />
      </header>
      <div className="flex-1 overflow-y-auto px-5 py-3 md:px-6">{children}</div>
      {footer && (
        <footer className="flex gap-3 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
          {footer}
        </footer>
      )}
    </dialog>
  );
}
