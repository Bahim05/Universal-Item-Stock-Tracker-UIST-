import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { FullPageLoading } from '../layout/FullPageLoading';
import { useAuth } from './AuthProvider';

// Menampilkan isi hanya untuk pengguna yang sudah login. Yang belum login
// diarahkan ke halaman Masuk, dan alamat yang tadi dituju disimpan supaya
// setelah masuk bisa kembali ke sana.
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoading />;
  if (!session) {
    return <Navigate to="/masuk" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}
