import { ChevronRight, LogOut, type LucideIcon, Store, UserRound, WalletCards } from 'lucide-react';
import { Link } from 'react-router';
import { useSignOut } from '../auth/useSignOut';

const links: { label: string; description: string; to: string; icon: LucideIcon }[] = [
  {
    label: 'Marketplace',
    description: 'Hubungkan toko dan tautkan produk',
    to: '/marketplace',
    icon: Store,
  },
  { label: 'Paket', description: 'Paket aktif dan kuota', to: '/paket', icon: WalletCards },
  { label: 'Akun', description: 'Nama dan nama usaha', to: '/akun', icon: UserRound },
];

// Halaman "Lainnya" di menu bawah HP: menu yang tidak muat di lima tempat.
export function MorePage() {
  const signOut = useSignOut();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-heading font-semibold">Lainnya</h1>
      <ul className="overflow-hidden rounded-lg border border-line bg-paper">
        {links.map((link) => (
          <li key={link.to} className="border-b border-line last:border-b-0">
            <Link to={link.to} className="flex items-center gap-4 px-4 py-3.5 hover:bg-ivory-50">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                <link.icon size={20} aria-hidden />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-body font-medium">{link.label}</span>
                <span className="text-small text-ink-500">{link.description}</span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-ink-500" />
            </Link>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={signOut}
        className="flex h-12 items-center justify-center gap-2 rounded-full border border-danger/40 bg-paper text-body font-medium text-danger transition-colors duration-150 hover:bg-danger-soft"
      >
        <LogOut size={18} aria-hidden />
        Keluar
      </button>
    </div>
  );
}
