import type { ReactNode } from 'react';

type TableCardProps = {
  toolbar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/*
 * Satu kartu untuk pencarian, filter, dan daftar. Bagiannya dipisah sekat
 * garis yang sengaja tidak menyentuh tepi kartu, jadi terbaca sebagai satu
 * kesatuan, bukan kotak-kotak terpisah.
 */
export function TableCard({ toolbar, footer, children }: TableCardProps) {
  return (
    <div className="rounded-xl border border-line bg-paper shadow-card">
      {toolbar && (
        <>
          <div className="p-4 md:px-5">{toolbar}</div>
          <div aria-hidden className="mx-4 h-px bg-line md:mx-5" />
        </>
      )}
      {children}
      {footer && <div className="px-4 pt-2 pb-4 text-small text-ink-500 md:px-5">{footer}</div>}
    </div>
  );
}
