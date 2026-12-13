import { cx } from '../../lib/cx';

// Warna kata penutup judul dan deskripsi, mengikuti latar seksinya.
const TONES = {
  mint: { accent: 'text-green-700', description: 'text-ink-600' },
  cream: { accent: 'text-coral-700', description: 'text-ink-600' },
  dark: { accent: 'text-sun-300', description: 'text-ink-on-dark' },
  // Di atas aqua, teks koral kurang kontras, jadi diberi sorotan kuning.
  aqua: {
    accent: 'rounded-sm bg-sun-300 box-decoration-clone px-2',
    description: 'text-green-950',
  },
} as const;

type SectionHeadingProps = {
  // Dipakai seksi sebagai aria-labelledby.
  id: string;
  title: string;
  // Kata penutup judul yang diberi warna.
  accent: string;
  // Tiap kalimat jadi satu baris, karena teks landing tidak memakai titik.
  description?: string | string[];
  align?: 'left' | 'center';
  tone?: keyof typeof TONES;
};

export function SectionHeading({
  id,
  title,
  accent,
  description,
  align = 'left',
  tone = 'mint',
}: SectionHeadingProps) {
  return (
    <div className={cx('flex flex-col gap-4', align === 'center' && 'items-center text-center')}>
      <h2 id={id} className="max-w-[20ch] text-section font-semibold tracking-tight text-balance">
        {title} <span className={TONES[tone].accent}>{accent}</span>
      </h2>
      {description && (
        <p className={cx('max-w-[56ch] text-body text-pretty', TONES[tone].description)}>
          {[description].flat().map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
