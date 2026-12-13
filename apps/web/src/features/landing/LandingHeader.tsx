import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { buttonClassName } from '../../components/Button';
import { Logo } from '../../components/Logo';
import { cx } from '../../lib/cx';
import { CONTAINER, NAV_LINKS } from './layout';

// Header menumpang di atas foto pembuka. Setelah halaman digulir, latarnya
// menjadi pinus tua supaya tautannya tetap terbaca.
export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry?.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      <div ref={sentinel} aria-hidden className="absolute top-0 h-6 w-px" />
      <header
        className={cx(
          'fixed inset-x-0 top-0 z-40 text-white transition-[background-color,box-shadow] duration-200',
          (scrolled || menuOpen) && 'bg-green-950 shadow-overlay',
        )}
      >
        <div className={cx(CONTAINER, 'flex h-18 items-center justify-between gap-4')}>
          <a
            href="#atas"
            aria-label="UIST, kembali ke atas"
            className="focus-visible:outline-green-300"
          >
            <Logo tone="onDark" />
          </a>

          <nav aria-label="Bagian halaman" className="hidden lg:block">
            <ul className="flex gap-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex h-11 items-center rounded-full px-4 text-small font-medium text-white/85 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-green-300"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <HeaderActions signedIn={signedIn} />
          </div>

          <button
            type="button"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            aria-controls="menu-landing"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-green-300 lg:hidden"
          >
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>

        {menuOpen && (
          <div id="menu-landing" className="border-t border-white/10 lg:hidden">
            <nav aria-label="Menu" className={cx(CONTAINER, 'flex flex-col gap-1 py-3')}>
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-12 items-center rounded-md px-3 font-medium hover:bg-white/10 focus-visible:outline-green-300"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2">
                <HeaderActions signedIn={signedIn} />
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}

function HeaderActions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <Link to="/dasbor" className={buttonClassName('inverse')}>
        Buka Dasbor
      </Link>
    );
  }
  return (
    <>
      <Link
        to="/masuk"
        className={buttonClassName('ghostOnDark', 'md', 'focus-visible:outline-green-300')}
      >
        Masuk
      </Link>
      <Link
        to="/daftar"
        className={buttonClassName('inverse', 'md', 'focus-visible:outline-green-300')}
      >
        Coba gratis
      </Link>
    </>
  );
}
