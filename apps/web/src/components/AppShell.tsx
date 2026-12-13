import {
  ArrowUpRight,
  History,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  Menu,
  Package,
  Plus,
  Store,
  UserRound,
  WalletCards,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { cx } from '../lib/cx';
import { Logo } from './Logo';

type NavItem = { label: string; to: string; icon: LucideIcon };
type NavSection = { label: string; items: NavItem[] };

// Pengelompokan dengan label seksi mengikuti NavBarDesktop(1).jpg.
const sections: NavSection[] = [
  {
    label: 'Stok',
    items: [
      { label: 'Dasbor', to: '/dasbor', icon: LayoutDashboard },
      { label: 'Produk', to: '/produk', icon: Package },
      { label: 'Riwayat Stok', to: '/riwayat', icon: History },
    ],
  },
  { label: 'Toko', items: [{ label: 'Marketplace', to: '/marketplace', icon: Store }] },
  {
    label: 'Akun',
    items: [
      { label: 'Paket', to: '/paket', icon: WalletCards },
      { label: 'Akun', to: '/akun', icon: UserRound },
    ],
  },
];

// Menu bawah di HP hanya muat lima tempat. Yang jarang dibuka masuk "Lainnya".
const bottomItems: NavItem[] = [
  { label: 'Dasbor', to: '/dasbor', icon: LayoutDashboard },
  { label: 'Produk', to: '/produk', icon: Package },
  { label: 'Riwayat', to: '/riwayat', icon: History },
  { label: 'Lainnya', to: '/lainnya', icon: Menu },
];

export type ShellPlan = {
  name: string;
  linkedProducts: number;
  maxLinkedProducts: number | null;
};

type AppShellProps = {
  // null selama data paket masih dimuat.
  plan: ShellPlan | null;
  onSignOut: () => void;
  children: ReactNode;
};

/*
 * Kerangka semua halaman yang wajib login. NavLink dari React Router
 * otomatis tahu menu mana yang sedang aktif dari alamat halaman, dan
 * memberi aria-current="page" untuk pembaca layar.
 */
export function AppShell({ plan, onSignOut, children }: AppShellProps) {
  return (
    <div className="min-h-dvh md:pl-64">
      <Sidebar plan={plan} onSignOut={onSignOut} />
      {/* Di HP sidebar tidak ada, jadi logo tampil di bar atas. */}
      <header className="flex h-14 items-center justify-between border-b border-line bg-paper px-4 md:hidden">
        <Logo />
        <SimulationBadge />
      </header>
      <main className="mx-auto max-w-[1280px] px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-12">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

/*
 * Penanda kecil bahwa semua toko di app ini dilayani marketplace simulasi
 * (adapter Shopee dan Tokopedia asli belum ada). Sengaja tidak mencolok:
 * saat demo, penjelasannya disampaikan secara lisan. Penanda ini juga
 * membuka halaman Simulasi pembeli di tab baru, supaya mudah diletakkan
 * berdampingan dengan UIST saat merekam.
 */
function SimulationBadge({ onDark = false }: { onDark?: boolean }) {
  return (
    <a
      href="/simulasi"
      target="_blank"
      rel="noreferrer"
      title="Buka Simulasi pembeli di tab baru"
      className={cx(
        'inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-caption transition-colors duration-150',
        onDark
          ? 'bg-green-800 text-ink-on-dark hover:text-white'
          : 'bg-mist-50 text-ink-500 ring-1 ring-line hover:text-ink-900',
      )}
    >
      <span
        aria-hidden
        className={cx('size-1.5 rounded-full', onDark ? 'bg-green-300' : 'bg-green-700')}
      />
      Mode simulasi
    </a>
  );
}

function quotaText(plan: ShellPlan) {
  return plan.maxLinkedProducts === null
    ? `${plan.linkedProducts} produk tertaut`
    : `${plan.linkedProducts} dari ${plan.maxLinkedProducts} produk tertaut`;
}

function Sidebar({ plan, onSignOut }: Omit<AppShellProps, 'children'>) {
  return (
    // Cincin fokus pinus hampir tak terlihat di atas pinus tua, jadi di
    // sidebar diganti pinus muda.
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-green-900 text-white md:flex [&_:focus-visible]:outline-green-300">
      <div className="flex flex-col items-start gap-3 px-6 pt-6 pb-4">
        <Logo tone="onDark" />
        <SimulationBadge onDark />
      </div>
      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3">
        {sections.map((section) => (
          <div key={section.label} className="mt-4 first:mt-2">
            <p className="px-3 pb-2 text-caption font-medium tracking-wide text-ink-on-dark uppercase">
              {section.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cx(
                        'group flex h-11 items-center gap-3 rounded-full px-4 text-small transition-colors duration-150',
                        isActive
                          ? 'bg-white font-medium text-green-900'
                          : 'text-ink-on-dark hover:bg-green-800 hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          size={18}
                          aria-hidden
                          className={cx(
                            'transition-transform duration-200 ease-enter motion-ok:group-hover:scale-115',
                            isActive && 'text-green-700',
                          )}
                        />
                        {item.label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {/* Paket aktif dan tombol Upgrade di bawah. */}
      <div className="m-3 mb-2 flex flex-col gap-3 rounded-md bg-green-800 p-3">
        {plan ? (
          <div>
            <p className="text-small font-medium">Paket {plan.name}</p>
            <p className="text-caption text-ink-on-dark">{quotaText(plan)}</p>
          </div>
        ) : (
          <div aria-hidden className="flex flex-col gap-1.5">
            <span className="h-4 w-24 rounded-full bg-green-900/60" />
            <span className="h-3 w-36 rounded-full bg-green-900/60" />
          </div>
        )}
        <Link
          to="/paket"
          className="inline-flex h-9 items-center justify-center gap-1 rounded-full bg-green-100 px-3 text-small font-medium text-green-900 transition-colors duration-150 hover:bg-white"
        >
          Upgrade paket
          <ArrowUpRight size={14} aria-hidden />
        </Link>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mx-3 mb-3 flex h-10 items-center gap-3 rounded-full px-4 text-small text-ink-on-dark transition-colors duration-150 hover:bg-green-800 hover:text-white"
      >
        <LogOut size={18} aria-hidden />
        Keluar
      </button>
    </aside>
  );
}

// Halaman yang di HP dibuka lewat "Lainnya", supaya menu itu tetap
// menyala saat halaman-halaman ini terbuka.
const MORE_PAGES = ['/marketplace', '/paket', '/akun'];

function BottomNav() {
  const { pathname } = useLocation();
  const inMore = MORE_PAGES.some((page) => pathname.startsWith(page));
  const [first, second, ...rest] = bottomItems;
  const renderItem = (item: NavItem) => (
    <li key={item.to} className="flex-1">
      <NavLink
        to={item.to}
        className={({ isActive }) =>
          cx(
            'flex h-16 flex-col items-center justify-center gap-1 text-caption',
            isActive || (item.to === '/lainnya' && inMore)
              ? 'font-medium text-green-900'
              : 'text-ink-500',
          )
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={cx(
                'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150',
                (isActive || (item.to === '/lainnya' && inMore)) && 'bg-green-100 text-green-700',
              )}
            >
              <item.icon size={20} aria-hidden />
            </span>
            {item.label}
          </>
        )}
      </NavLink>
    </li>
  );

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex items-center px-1">
        {first && renderItem(first)}
        {second && renderItem(second)}
        <li className="flex flex-1 justify-center">
          {/* Tombol tengah menonjol, pola NavBarPhone.png. Membuka halaman
              Produk dengan panel tambah produk langsung terbuka. */}
          <Link
            to="/produk?tambah=1"
            aria-label="Tambah produk"
            className="flex h-12 w-16 items-center justify-center rounded-full bg-green-700 text-white shadow-card transition-[background-color,transform] duration-150 hover:bg-green-800 motion-ok:active:scale-[0.95]"
          >
            <Plus size={24} aria-hidden strokeWidth={2.25} />
          </Link>
        </li>
        {rest.map(renderItem)}
      </ul>
    </nav>
  );
}
