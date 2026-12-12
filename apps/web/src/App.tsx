import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { ToastProvider } from './components/Toast';
import { AuthProvider } from './features/auth/AuthProvider';
import { queryClient } from './lib/query-client';
import { router } from './router';

// Urutan penyedia (provider) dari luar ke dalam: cache data, status login,
// notifikasi, lalu halaman. Semua halaman bisa memakai ketiganya.
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
