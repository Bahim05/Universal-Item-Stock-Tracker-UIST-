import { LoaderCircle } from 'lucide-react';

// Tampil sebentar saat sesi login masih dibaca dari penyimpanan browser.
export function FullPageLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-green-700">
      <LoaderCircle size={28} aria-hidden className="animate-spin" />
      <span className="sr-only">Memuat</span>
    </div>
  );
}
