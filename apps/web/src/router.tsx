import { createBrowserRouter, Navigate } from 'react-router';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { RequireAuth } from './features/auth/RequireAuth';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { SignInPage } from './features/auth/SignInPage';
import { SignUpPage } from './features/auth/SignUpPage';
import { HistoryPage } from './features/history/HistoryPage';
import { AppLayout } from './features/layout/AppLayout';
import { MorePage } from './features/layout/MorePage';
import { NotFoundPage } from './features/layout/NotFoundPage';
import { PlaceholderPage } from './features/layout/PlaceholderPage';
import { ConnectCallbackPage } from './features/marketplace/ConnectCallbackPage';
import { MarketplacePage } from './features/marketplace/MarketplacePage';
import { SimulatorConsentPage } from './features/marketplace/SimulatorConsentPage';
import { ProductDetailPage } from './features/products/ProductDetailPage';
import { ProductsPage } from './features/products/ProductsPage';
import { BuyerSimulationPage } from './features/simulation/BuyerSimulationPage';

// Daftar semua alamat halaman. Halaman di dalam AppLayout wajib login.
// Alamat memakai bahasa Indonesia supaya sama dengan teks menu.
export const router = createBrowserRouter([
  // Landing page dibangun di 7e, Dasbor menyusul. Sementara itu alamat
  // utama ke Produk, halaman pertama alur demo.
  { path: '/', element: <Navigate to="/produk" replace /> },
  { path: '/masuk', element: <SignInPage /> },
  { path: '/daftar', element: <SignUpPage /> },
  { path: '/lupa-password', element: <ForgotPasswordPage /> },
  { path: '/atur-password', element: <ResetPasswordPage /> },
  {
    element: <AppLayout />,
    children: [
      {
        path: '/dasbor',
        element: (
          <PlaceholderPage
            title="Dasbor"
            description="Ringkasan stok, listing yang gagal sinkron, dan aktivitas terbaru menyusul di bagian 7c."
          />
        ),
      },
      { path: '/produk', element: <ProductsPage /> },
      { path: '/produk/:id', element: <ProductDetailPage /> },
      { path: '/riwayat', element: <HistoryPage /> },
      { path: '/marketplace', element: <MarketplacePage /> },
      { path: '/marketplace/callback', element: <ConnectCallbackPage /> },
      {
        path: '/paket',
        element: (
          <PlaceholderPage
            title="Paket"
            description="Paket aktif, kuota terpakai, dan simulasi upgrade menyusul di bagian 7d."
          />
        ),
      },
      {
        path: '/akun',
        element: (
          <PlaceholderPage
            title="Akun"
            description="Ubah nama dan nama usaha menyusul di bagian 7d."
          />
        ),
      },
      { path: '/lainnya', element: <MorePage /> },
    ],
  },
  // Halaman izin marketplace tiruan. Berdiri sendiri di luar kerangka app,
  // seperti halaman izin milik marketplace asli, tetapi tetap wajib login.
  {
    path: '/izin-toko/:marketplace',
    element: (
      <RequireAuth>
        <SimulatorConsentPage />
      </RequireAuth>
    ),
  },
  // Simulasi pembeli untuk demo: dibuka di jendela terpisah, di luar
  // kerangka app, tetapi tetap wajib login (memesan di toko akun ini).
  {
    path: '/simulasi',
    element: (
      <RequireAuth>
        <BuyerSimulationPage />
      </RequireAuth>
    ),
  },
  { path: '*', element: <NotFoundPage /> },
]);
