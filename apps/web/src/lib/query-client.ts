import { QueryClient } from '@tanstack/react-query';

// Data stok di halaman yang sedang terbuka diambil ulang setiap 3 detik,
// supaya pesanan dari marketplace langsung terlihat tanpa memuat ulang
// halaman. TanStack Query berhenti mengambil ulang saat tab tidak terlihat.
export const LIVE_REFRESH_MS = 3000;

// TanStack Query menyimpan hasil panggilan API di cache dan mengatur status
// loading serta error. Data dianggap segar selama 30 detik, dan setiap aksi
// yang mengubah data akan meminta data terkait diambil ulang.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});
