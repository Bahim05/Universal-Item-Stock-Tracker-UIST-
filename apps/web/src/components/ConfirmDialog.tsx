import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from './Button';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  // Aksi yang menghapus atau melepas sesuatu memakai tombol merah.
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/*
 * Pertanyaan ya atau tidak sebelum aksi yang sulit dibatalkan, misalnya
 * menghapus produk. Memakai <dialog> bawaan browser seperti Sheet, jadi
 * fokus terkunci dan tombol Esc membatalkan. Fokus awal di tombol Batal,
 * supaya Enter yang tidak disengaja tidak langsung menghapus.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onCancel();
      }}
      className="m-auto w-[min(100%-2rem,420px)] flex-col gap-4 rounded-lg bg-paper p-6 text-ink-900 shadow-overlay open:flex animate-toast-in backdrop:bg-ink-900/40"
    >
      <h2 id={titleId} className="text-title font-semibold">
        {title}
      </h2>
      <div className="text-small text-ink-600">{children}</div>
      <div className="mt-2 flex justify-end gap-3">
        {/* Fokus awal sengaja di Batal supaya aksi berbahaya tidak terjadi tanpa sengaja. */}
        <Button variant="outline" onClick={onCancel} disabled={loading} autoFocus>
          Batal
        </Button>
        <Button variant={danger ? 'danger' : 'dark'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
