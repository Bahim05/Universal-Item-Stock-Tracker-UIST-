import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { Logo } from '../../components/Logo';
import { SyncDemo } from '../../components/SyncDemo';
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
 * kartu form di kanan. Fotonya diganti peragaan sinkron stok supaya
 * pengunjung langsung melihat apa yang dikerjakan app ini. Di HP panel
 * kirinya menjadi pita pendek, dan form langsung terlihat.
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
    return <Navigate to={from ?? '/dasbor'} replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <BrandPanel />

      <header className="bg-ledger px-5 pt-6 pb-16 text-white lg:hidden">
        <div className="mx-auto max-w-[440px]">
          <div className="flex items-center justify-between gap-4">
            <Logo tone="onDark" />
            <BackHome />
          </div>
          <p className="mt-4 text-title font-semibold">Stok sama di semua marketplace.</p>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-5 pb-10 lg:items-center lg:py-10">
        <div className="relative -mt-8 flex w-full max-w-[440px] flex-col gap-7 rounded-xl bg-paper p-6 shadow-card sm:p-10 lg:mt-0">
          <div className="flex flex-col gap-2">
            <h1 className="text-[2rem] leading-tight font-semibold tracking-tight text-balance sm:text-display">
              {title}
            </h1>
            <p className="text-small text-pretty text-ink-500">{description}</p>
          </div>
          {children}
          {footer && (
            <div className="border-t border-line pt-6 text-center text-small text-ink-600">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Panel kiri di desktop. Menempel di layar (sticky) supaya tidak ikut
// bergeser kalau form-nya lebih panjang dari layar.
function BrandPanel() {
  return (
    <aside className="bg-ledger hidden text-white short:gap-3 short:py-6 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:gap-6 lg:overflow-y-auto lg:p-10 xl:p-14">
      <div className="mx-auto flex w-full max-w-[520px] items-center justify-between gap-4">
        <Logo tone="onDark" />
        <BackHome />
      </div>
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-8 short:gap-5">
        <div className="flex flex-col gap-4 short:gap-2">
          <p className="text-hero font-semibold tracking-tight text-balance">
            Stok sama di semua marketplace.
          </p>
          <p className="max-w-[46ch] text-body text-pretty text-ink-on-dark">
            Saat pesanan masuk di salah satu marketplace, UIST akan otomatis menyesuaikan stok di
            seluruh toko.
          </p>
        </div>
        <SyncDemo />
      </div>
      {/* Penyeimbang tinggi logo, supaya isi utama berada di tengah panel. */}
      <div aria-hidden className="h-11" />
    </aside>
  );
}

function BackHome() {
  return (
    <Link
      to="/"
      className="-mr-3 inline-flex h-11 items-center gap-2 rounded-full px-3 text-small font-medium text-ink-on-dark transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-green-300"
    >
      <ArrowLeft size={16} aria-hidden />
      Kembali ke beranda
    </Link>
  );
}
