import { Hammer } from 'lucide-react';

type PlaceholderPageProps = { title: string; description: string };

// Halaman yang belum dibangun di Fase 7. Diganti satu per satu di bagian
// 7b sampai 7d, supaya menu sudah bisa diklik sejak 7a.
export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-heading font-semibold">{title}</h1>
      <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-paper px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-green-100 text-green-700">
          <Hammer size={22} aria-hidden />
        </span>
        <h2 className="text-title font-semibold">Halaman ini sedang dibuat</h2>
        <p className="max-w-sm text-small text-ink-500">{description}</p>
      </div>
    </div>
  );
}
