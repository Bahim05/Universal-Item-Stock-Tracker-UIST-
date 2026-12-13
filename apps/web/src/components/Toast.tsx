import { CircleCheck, CircleX, type LucideIcon, X } from 'lucide-react';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { cx } from '../lib/cx';

type ToastTone = 'success' | 'error' | 'order';

type ToastOptions = {
  title?: string;
  // Warna cincin penanda untuk pesanan, sama dengan legenda grafik.
  marker?: string;
};

type ToastItem = ToastOptions & {
  id: number;
  tone: ToastTone;
  message: string;
  leaving: boolean;
};

type ShowToast = (tone: ToastTone, message: string, options?: ToastOptions) => void;

const ToastContext = createContext<ShowToast | null>(null);

// Notifikasi tertutup sendiri setelah 5 detik. Cukup untuk membaca satu
// kalimat pendek tanpa menumpuk di layar.
const AUTO_CLOSE_MS = 5000;

const toneStyles: Record<'success' | 'error', { icon: LucideIcon; iconClass: string }> = {
  success: { icon: CircleCheck, iconClass: 'text-green-300' },
  error: { icon: CircleX, iconClass: 'text-danger-on-dark' },
};

let nextId = 1;

/*
 * Penyedia notifikasi. Komponen di dalamnya memanggil useToast() untuk
 * menampilkan pesan, tanpa perlu tahu di mana notifikasi digambar.
 * Istilahnya "context" di React: nilai yang bisa dibaca semua komponen di
 * bawah penyedia tanpa dioper lewat prop satu per satu.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  }, []);

  const remove = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback<ShowToast>((tone, message, options) => {
    setToasts((list) => [...list, { ...options, id: nextId++, tone, message, leaving: false }]);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      {/* role="status" membuat pembaca layar membacakan pesan baru tanpa
          memindahkan fokus. Di HP notifikasi berada di atas menu bawah. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
      >
        {toasts.map((toast) => (
          <ToastView key={toast.id} toast={toast} onDismiss={dismiss} onRemoved={remove} />
        ))}
      </div>
    </ToastContext>
  );
}

type ToastViewProps = {
  toast: ToastItem;
  onDismiss: (id: number) => void;
  onRemoved: (id: number) => void;
};

function ToastView({ toast, onDismiss, onRemoved }: ToastViewProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      onAnimationEnd={(event) => {
        if (toast.leaving && event.target === event.currentTarget) onRemoved(toast.id);
      }}
      className={cx(
        'pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg bg-green-900 [&_:focus-visible]:outline-green-300 py-3 pr-2 pl-4 text-small text-white shadow-overlay',
        toast.leaving ? 'animate-toast-out' : 'animate-toast-in',
      )}
    >
      <ToastMark toast={toast} />
      <p className="flex-1">
        {toast.title && <span className="block font-semibold">{toast.title}</span>}
        <span className={cx(toast.title && 'text-ink-on-dark')}>{toast.message}</span>
      </p>
      <button
        type="button"
        aria-label="Tutup notifikasi"
        onClick={() => onDismiss(toast.id)}
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-on-dark transition-colors duration-150 hover:bg-green-800 hover:text-white"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}

function ToastMark({ toast }: { toast: ToastItem }) {
  if (toast.tone === 'order') {
    return (
      <span aria-hidden className={cx('size-3.5 shrink-0 rounded-full border-3', toast.marker)} />
    );
  }
  const { icon: Icon, iconClass } = toneStyles[toast.tone];
  return <Icon size={20} aria-hidden className={cx('shrink-0', iconClass)} />;
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) {
    throw new Error('useToast harus dipakai di dalam <ToastProvider>');
  }
  return show;
}
