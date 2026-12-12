import { QueryClient } from '@tanstack/react-query';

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
