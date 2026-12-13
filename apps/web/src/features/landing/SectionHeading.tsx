import { cx } from '../../lib/cx';

type SectionHeadingProps = {
  // Dipakai seksi sebagai aria-labelledby.
  id: string;
  title: string;
  // Kata penutup judul yang diberi warna pinus.
  accent: string;
  description?: string;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
};

export function SectionHeading({
  id,
  title,
  accent,
  description,
  align = 'left',
  tone = 'light',
}: SectionHeadingProps) {
  return (
    <div className={cx('flex flex-col gap-4', align === 'center' && 'items-center text-center')}>
      <h2 id={id} className="max-w-[20ch] text-section font-semibold tracking-tight text-balance">
        {title}{' '}
        <span className={tone === 'dark' ? 'text-green-300' : 'text-green-700'}>{accent}</span>
      </h2>
      {description && (
        <p
          className={cx(
            'max-w-[56ch] text-body text-pretty',
            tone === 'dark' ? 'text-ink-on-dark' : 'text-ink-600',
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
