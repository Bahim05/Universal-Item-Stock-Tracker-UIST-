// Ukuran bersama semua seksi landing page (docs/07): lebar isi 1200 px,
// jarak antarseksi 120 px di desktop dan 72 px di HP.
export const CONTAINER = 'mx-auto w-full max-w-[1240px] px-5';
export const SECTION = 'scroll-mt-16 py-[72px] lg:py-[120px]';

export const NAV_LINKS = [
  { href: '#fitur', label: 'Fitur' },
  { href: '#cara-kerja', label: 'Cara kerja' },
  { href: '#paket', label: 'Paket' },
  { href: '#tim', label: 'Tim' },
  { href: '#faq', label: 'FAQ' },
] as const;
