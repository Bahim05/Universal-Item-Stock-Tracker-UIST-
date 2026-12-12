import type { LucideIcon } from 'lucide-react';
import { cx } from '../lib/cx';
import { type StockLevel, StockNumber } from './StockNumber';

type StatCardProps = {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  // Satu kartu per baris boleh disorot dengan latar hijau tua
  // (pola DektopDashboard.jpg), untuk angka yang paling perlu dilihat.
  highlight?: boolean;
  level?: StockLevel;
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight = false,
  level,
}: StatCardProps) {
  return (
    <section
      aria-label={label}
      className={cx(
        'flex min-w-0 flex-col gap-2 rounded-lg p-3.5 md:gap-3 md:p-5',
        highlight ? 'bg-green-900 text-white' : 'border border-line bg-paper shadow-card',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className={cx(
            'text-caption font-medium md:text-small',
            highlight ? 'text-ink-on-dark' : 'text-ink-600',
          )}
        >
          {label}
        </h2>
        <span
          className={cx(
            'hidden size-9 shrink-0 items-center justify-center rounded-full md:flex',
            highlight ? 'bg-green-800 text-lime-400' : 'bg-green-100 text-green-700',
          )}
        >
          <Icon size={18} aria-hidden />
        </span>
      </div>
      <StockNumber
        value={value}
        level={highlight ? 'normal' : level}
        className="text-heading md:text-stat"
      />
      {/* Di HP tiga kartu berjajar dalam satu baris, jadi keterangan disembunyikan. */}
      <p
        className={cx(
          'hidden text-small md:block',
          highlight ? 'text-ink-on-dark' : 'text-ink-500',
        )}
      >
        {hint}
      </p>
    </section>
  );
}
