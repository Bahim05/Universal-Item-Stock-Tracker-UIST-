import {
  ArrowUpRight,
  History,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  Package,
  Plus,
  Store,
  UserRound,
  WalletCards,
} from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Logo } from './Logo';

type NavItem = { label: string; href: string; icon: LucideIcon };
type NavSection = { label: string; items: NavItem[] };

// Pengelompokan dengan label seksi mengikuti NavBarDesktop(1).jpg.
const sections: NavSection[] = [
  {
    label: 'Stok',
    items: [
      { label: 'Dasbor', href: '/dasbor', icon: LayoutDashboard },
      { label: 'Produk', href: '/produk', icon: Package },
      { label: 'Riwayat Stok', href: '/riwayat', icon: History },
    ],
  },
  { label: 'Toko', items: [{ label: 'Marketplace', href: '/marketplace', icon: Store }] },
  {
    label: 'Akun',
    items: [
      { label: 'Paket', href: '/paket', icon: WalletCards },
      { label: 'Akun', href: '/akun', icon: UserRound },
    ],
  },
];

// Menu bawah di HP hanya muat lima tempat. Yang jarang dibuka masuk "Lainnya".
const bottomItems: NavItem[] = [
  { label: 'Dasbor', href: '/dasbor', icon: LayoutDashboard },
  { label: 'Produk', href: '/produk', icon: Package },
  { label: 'Riwayat', href: '/riwayat', icon: History },
  { label: 'Lainnya', href: '/lainnya', icon: Menu },
];

type AppShellProps = {
  activeHref: string;
  plan: { name: string; linkedProducts: number; maxLinkedProducts: number | null };
  // Tombol limau di tengah menu bawah HP, misalnya "Tambah produk".
  primaryAction?: { label: string; onClick: () => void };
  children: ReactNode;
};

// Router baru dipasang di Fase 7. Sampai saat itu tautan menu tidak
// berpindah halaman, supaya halaman contoh tidak dimuat ulang.
function preventNavigation(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
}

export function AppShell({ activeHref, plan, primaryAction, children }: AppShellProps) {
  return (
    <div className="min-h-dvh md:pl-64">
      <Sidebar activeHref={activeHref} plan={plan} />
      {/* Di HP sidebar tidak ada, jadi logo tampil di bar atas. */}
      <header className="flex h-14 items-center border-b border-line bg-paper px-4 md:hidden">
        <Logo />
      </header>
      <main className="mx-auto max-w-[1280px] px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-12">
        {children}
      </main>
      <BottomNav activeHref={activeHref} primaryAction={primaryAction} />
    </div>
  );
}

function Sidebar({ activeHref, plan }: Pick<AppShellProps, 'activeHref' | 'plan'>) {
  const quota =
    plan.maxLinkedProducts === null
      ? `${plan.linkedProducts} produk tertaut`
      : `${plan.linkedProducts} dari ${plan.maxLinkedProducts} produk tertaut`;

  return (
    // Cincin fokus hijau sedang hampir tak terlihat di atas hijau tua, jadi di
    // sidebar diganti limau.
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-green-900 text-white md:flex [&_:focus-visible]:outline-lime-400">
      <div className="px-6 pt-6 pb-4">
        <Logo tone="onDark" />
      </div>
      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3">
        {sections.map((section) => (
          <div key={section.label} className="mt-4 first:mt-2">
            <p className="px-3 pb-2 text-caption font-medium tracking-wide text-ink-on-dark uppercase">
              {section.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = item.href === activeHref;
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={preventNavigation}
                      aria-current={active ? 'page' : undefined}
                      className={cx(
                        'flex h-11 items-center gap-3 rounded-sm px-3 text-small transition-colors duration-150',
                        active
                          ? 'bg-green-800 font-medium text-white'
                          : 'text-ink-on-dark hover:bg-green-800/60 hover:text-white',
                      )}
                    >
                      <item.icon
                        size={18}
                        aria-hidden
                        className={active ? 'text-lime-400' : undefined}
                      />
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {/* Paket aktif dan tombol Upgrade limau di bawah, pola NavBarDesktop(1). */}
      <div className="m-3 flex flex-col gap-3 rounded-md bg-green-800 p-3">
        <div>
          <p className="text-small font-medium">Paket {plan.name}</p>
          <p className="text-caption text-ink-on-dark">{quota}</p>
        </div>
        <a
          href="/paket"
          onClick={preventNavigation}
          className="inline-flex h-9 items-center justify-center gap-1 rounded-full bg-lime-400 px-3 text-small font-medium text-green-900 transition-colors duration-150 hover:bg-lime-500"
        >
          Upgrade paket
          <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </aside>
  );
}

function BottomNav({
  activeHref,
  primaryAction,
}: Pick<AppShellProps, 'activeHref' | 'primaryAction'>) {
  const [first, second, ...rest] = bottomItems;
  const renderItem = (item: NavItem) => {
    const active = item.href === activeHref;
    return (
      <li key={item.href} className="flex-1">
        <a
          href={item.href}
          onClick={preventNavigation}
          aria-current={active ? 'page' : undefined}
          className={cx(
            'flex h-16 flex-col items-center justify-center gap-1 text-caption',
            active ? 'font-medium text-green-900' : 'text-ink-500',
          )}
        >
          <span
            className={cx(
              'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150',
              active && 'bg-green-100 text-green-700',
            )}
          >
            <item.icon size={20} aria-hidden />
          </span>
          {item.label}
        </a>
      </li>
    );
  };

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex items-center px-1">
        {first && renderItem(first)}
        {second && renderItem(second)}
        {primaryAction && (
          <li className="flex flex-1 justify-center">
            {/* Tombol tengah menonjol, pola NavBarPhone.png. */}
            <button
              type="button"
              onClick={primaryAction.onClick}
              aria-label={primaryAction.label}
              className="flex h-12 w-16 items-center justify-center rounded-full bg-lime-400 text-green-900 shadow-card transition-[background-color,transform] duration-150 hover:bg-lime-500 motion-ok:active:scale-[0.95]"
            >
              <Plus size={24} aria-hidden strokeWidth={2.25} />
            </button>
          </li>
        )}
        {rest.map(renderItem)}
      </ul>
    </nav>
  );
}
