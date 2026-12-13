import { Link } from 'react-router';
import { Logo } from '../../components/Logo';
import { cx } from '../../lib/cx';
import { CONTAINER, NAV_LINKS } from './layout';
import { TEAM } from './TeamSection';

const linkClass =
  'text-ink-on-dark underline-offset-4 transition-colors duration-150 hover:text-white hover:underline focus-visible:outline-green-300';

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="bg-green-950 text-white">
      <div
        className={cx(
          CONTAINER,
          'grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.4fr]',
        )}
      >
        <div className="flex flex-col items-start gap-4">
          <Logo tone="onDark" />
          <p className="max-w-[32ch] text-small text-ink-on-dark">
            <span className="block">Universal Item Stock Tracker</span>
            <span className="block">Stok sama di semua marketplace</span>
          </p>
        </div>

        <FooterColumn title="Halaman">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} className={linkClass}>
                {link.label}
              </a>
            </li>
          ))}
        </FooterColumn>

        <FooterColumn title="Akun">
          {signedIn ? (
            <li>
              <Link to="/dasbor" className={linkClass}>
                Dasbor
              </Link>
            </li>
          ) : (
            <>
              <li>
                <Link to="/masuk" className={linkClass}>
                  Masuk
                </Link>
              </li>
              <li>
                <Link to="/daftar" className={linkClass}>
                  Daftar
                </Link>
              </li>
            </>
          )}
        </FooterColumn>

        <FooterColumn title="Tim">
          {TEAM.map((member) => (
            <li key={member.name} className="text-ink-on-dark">
              {member.name}
            </li>
          ))}
        </FooterColumn>
      </div>
      <div className="border-t border-white/10">
        <p
          className={cx(
            CONTAINER,
            'flex flex-wrap justify-between gap-x-8 gap-y-1 py-6 text-caption text-ink-on-dark',
          )}
        >
          <span>© 2026 Tim UIST</span>
          <span>Shopee dan Tokopedia di prototype ini hanya simulasi</span>
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-body font-semibold">{title}</h2>
      <ul className="flex flex-col gap-2.5 text-small">{children}</ul>
    </div>
  );
}
