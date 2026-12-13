import { Link } from 'react-router';
import { Logo } from '../../components/Logo';

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="text-heading font-semibold">Halaman tidak ditemukan</h1>
        <p className="text-small text-ink-500">Alamat ini tidak ada di UIST.</p>
      </div>
      <Link
        to="/dasbor"
        className="inline-flex h-11 items-center rounded-full bg-green-700 px-5 font-medium text-white transition-colors duration-150 hover:bg-green-800"
      >
        Ke Dasbor
      </Link>
    </main>
  );
}
