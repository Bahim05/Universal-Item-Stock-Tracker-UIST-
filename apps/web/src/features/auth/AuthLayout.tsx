import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Logo } from '../../components/Logo';
import { StockNumber } from '../../components/StockNumber';
import { SyncStatusLabel } from '../../components/SyncStatusLabel';
import { FullPageLoading } from '../layout/FullPageLoading';
import { useAuth } from './AuthProvider';

type AuthLayoutProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  // Halaman atur password baru justru butuh sesi (dari tautan email),
  // jadi tidak mengarahkan pengguna yang sudah login.
  allowSignedIn?: boolean;
};

/*
 * Layout halaman tanpa login, pola DesktopSignIn.jpg: visual di kiri dan
 * form di kanan. Fotonya diganti cuplikan tampilan UIST supaya pengunjung
 * langsung melihat apa yang dikerjakan app ini. Di HP hanya form.
 */
export function AuthLayout({
  title,
  description,
  children,
  footer,
  allowSignedIn,
}: AuthLayoutProps) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoading />;
  if (session && !allowSignedIn) {
    const from = (location.state as { from?: string } | null)?.from;
    // Halaman awal sementara Produk, sampai Dasbor selesai dibuat.
    return <Navigate to={from ?? '/produk'} replace />;
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ProductPreview />
      <main className="flex flex-col px-5 py-6 sm:px-10 lg:justify-center lg:py-12">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center gap-8 py-10 lg:flex-none lg:py-0">
          <div className="flex flex-col gap-2">
            <h1 className="text-heading font-semibold">{title}</h1>
            <p className="text-small text-ink-500">{description}</p>
          </div>
          {children}
          {footer && <div className="text-center text-small text-ink-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

// Cuplikan tampilan app, bukan data asli: satu produk yang stoknya sama di
// dua toko. Menjelaskan inti UIST tanpa angka atau klaim karangan.
function ProductPreview() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-green-900 p-12 text-white lg:flex">
      <Logo tone="onDark" />
      <div className="flex max-w-md flex-col gap-10">
        <div className="flex flex-col gap-4">
          <p className="text-display font-semibold tracking-tight">
            Stok sama di semua marketplace.
          </p>
          <p className="text-body text-ink-on-dark">
            Pesanan masuk di satu toko, stok di toko lain ikut diperbarui. Tidak perlu lagi mengubah
            angka satu per satu.
          </p>
        </div>
        <div
          aria-hidden
          className="flex flex-col gap-4 rounded-lg bg-paper p-5 text-ink-900 shadow-overlay"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-body font-medium">Kaos Polos Hitam M</p>
              <p className="text-caption text-ink-500">KAOS-HTM-M</p>
            </div>
            <div className="text-right">
              <p className="text-caption text-ink-500">Stok</p>
              <StockNumber value={64} className="text-heading" />
            </div>
          </div>
          <div className="flex gap-4 border-t border-line pt-4">
            <SyncStatusLabel status="synced" shop="Shopee" />
            <SyncStatusLabel status="synced" shop="Tokopedia" />
          </div>
        </div>
      </div>
      <p className="text-caption text-ink-on-dark">
        Proyek PKM-K Informatika Universitas Diponegoro
      </p>
    </aside>
  );
}
