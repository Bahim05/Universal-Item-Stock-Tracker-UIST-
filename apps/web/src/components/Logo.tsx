import { cx } from '../lib/cx';

type LogoProps = {
  // onDark: di atas hijau tua (sidebar). onLight: di atas latar terang.
  tone?: 'onDark' | 'onLight';
  className?: string;
};

/*
 * Logo UIST. Simbolnya digambar ulang sebagai SVG dari koordinat file asli
 * apps/web/public/logo-uist.png, supaya warnanya bisa berganti mengikuti
 * latar. Bagian gelap logo tidak akan terlihat di atas sidebar hijau tua,
 * jadi di sana bagian itu menjadi putih. Warna di sini sama dengan file
 * logo, bukan token palet, karena logo punya warna sendiri.
 */
export function Logo({ tone = 'onLight', className }: LogoProps) {
  const dark = tone === 'onDark' ? '#ffffff' : '#02321f';
  const lime = '#acd43b';
  return (
    <span className={cx('flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 480 436" className="h-7 w-auto shrink-0" aria-hidden>
        <polygon points="152,0 480,0 480,164 335,164 238,267 168,267 0,436 0,150" fill={dark} />
        <polygon points="362,213 480,213 480,344 386,436 77,436 194,316 266,316" fill={lime} />
      </svg>
      <span className="text-title leading-none font-semibold tracking-wide" style={{ color: dark }}>
        UIST
      </span>
    </span>
  );
}
