import { useQuery } from '@tanstack/react-query';
import type { BillingSummary } from '@uist/shared';
import { Outlet } from 'react-router';
import { AppShell } from '../../components/AppShell';
import { api } from '../../lib/api';
import { RequireAuth } from '../auth/RequireAuth';
import { useSignOut } from '../auth/useSignOut';
import { useOrderNotifications } from './useOrderNotifications';

// Kunci cache TanStack Query untuk ringkasan paket. Halaman lain yang
// mengubah pemakaian (menautkan produk, ganti paket) meminta kunci ini
// diambil ulang.
export const billingQueryKey = ['billing'] as const;

// Layout semua halaman yang wajib login. <Outlet /> adalah tempat React
// Router menaruh halaman anak (Produk, Dasbor, dan seterusnya) di dalam
// kerangka yang sama.
export function AppLayout() {
  return (
    <RequireAuth>
      <SignedInShell />
    </RequireAuth>
  );
}

function SignedInShell() {
  const signOut = useSignOut();
  useOrderNotifications();
  const billing = useQuery({
    queryKey: billingQueryKey,
    queryFn: () => api<BillingSummary>('/api/billing'),
  });

  const plan = billing.data
    ? {
        name: billing.data.plan.name,
        linkedProducts: billing.data.usage.linkedProducts,
        maxLinkedProducts: billing.data.plan.maxLinkedProducts,
      }
    : null;

  return (
    <AppShell plan={plan} onSignOut={signOut}>
      <Outlet />
    </AppShell>
  );
}
