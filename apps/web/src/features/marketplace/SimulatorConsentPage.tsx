import { useQuery } from '@tanstack/react-query';
import { MARKETPLACE_LABELS, type Me, marketplaceSchema } from '@uist/shared';
import { Check, ShieldCheck, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Logo } from '../../components/Logo';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { useSimulatorAllow } from './api';

const permissions = [
  'Melihat daftar barang dan stoknya',
  'Mengubah angka stok barang yang ditautkan',
  'Menerima pemberitahuan setiap ada pesanan',
];

/*
 * Halaman izin marketplace tiruan. Di marketplace asli, halaman seperti ini
 * milik Shopee atau Tokopedia, dan penjual login di sana lalu menekan
 * Izinkan. Di simulator, akun UIST sekaligus berperan sebagai akun penjual.
 *
 * Tampilannya sengaja bergaya UIST yang netral, tanpa logo, warna, atau
 * tata letak resmi marketplace asli, supaya tidak meniru merek orang lain.
 * Bahwa ini simulasi dijelaskan oleh penanda "Mode simulasi" di app dan
 * secara lisan saat demo.
 */
export function SimulatorConsentPage() {
  const params = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const allow = useSimulatorAllow();
  // Nama toko tiruan sama dengan nama usaha di profil (lihat simulator.service.ts).
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/api/me') });
  const parsed = marketplaceSchema.safeParse(params.marketplace);

  if (!parsed.success) {
    return (
      <ConsentFrame>
        <Alert tone="error">Marketplace tidak dikenal.</Alert>
      </ConsentFrame>
    );
  }
  const marketplace = parsed.data;
  const name = MARKETPLACE_LABELS[marketplace];

  async function handleAllow() {
    try {
      const { redirectUrl } = await allow.mutateAsync(marketplace);
      // Alamat callback berada di app ini, jadi cukup pindah halaman tanpa
      // memuat ulang seluruh app.
      const url = new URL(redirectUrl);
      navigate(url.pathname + url.search, { replace: true });
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal memberi izin.');
    }
  }

  function handleDeny() {
    showToast('error', `Izin ke ${name} dibatalkan. Toko tidak dihubungkan.`);
    navigate('/marketplace', { replace: true });
  }

  return (
    <ConsentFrame>
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-md bg-green-100 text-green-700">
          <Store size={20} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-caption text-ink-500">Hubungkan toko {name}</p>
          <p className="truncate text-body font-medium">
            {me.data?.businessName || me.data?.fullName || 'Toko kamu'}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-heading font-semibold">Izinkan UIST mengakses toko kamu?</h1>
        <p className="text-small text-ink-600">
          Setelah terhubung, stok barang yang kamu tautkan di {name} akan disamakan otomatis dengan
          stok UIST.
        </p>
      </div>
      <ul className="flex flex-col gap-3 rounded-md bg-ivory-50 p-4">
        {permissions.map((p) => (
          <li key={p} className="flex items-start gap-3 text-small">
            <Check size={18} aria-hidden className="mt-px shrink-0 text-success" />
            {p}
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2 text-caption text-ink-500">
        <ShieldCheck size={16} aria-hidden className="shrink-0" />
        UIST tidak bisa melihat password, saldo, atau data pembeli. Akses bisa dicabut kapan saja
        dengan memutuskan toko di halaman Marketplace.
      </p>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={handleDeny} disabled={allow.isPending}>
          Tolak
        </Button>
        <Button variant="dark" onClick={handleAllow} loading={allow.isPending}>
          Izinkan
        </Button>
      </div>
    </ConsentFrame>
  );
}

function ConsentFrame({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-6 rounded-xl border border-line bg-paper p-6 shadow-card sm:p-8">
        {children}
      </div>
      <p className="flex items-center gap-2 text-caption text-ink-500">
        Diminta oleh <Logo className="scale-75" />
      </p>
    </main>
  );
}
