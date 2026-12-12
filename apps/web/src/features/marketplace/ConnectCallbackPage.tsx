import { MARKETPLACE_LABELS, marketplaceSchema } from '@uist/shared';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useToast } from '../../components/Toast';
import { ActionError } from './ActionError';
import { useConnectShop } from './api';

/*
 * Tujuan setelah penjual menekan Izinkan. Alamatnya membawa marketplace
 * dan kode sekali pakai, lalu kode itu ditukar dengan koneksi toko.
 */
export function ConnectCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const connect = useConnectShop();
  const parsed = marketplaceSchema.safeParse(params.get('marketplace'));
  const code = params.get('code');
  // Mode pengembangan React menjalankan efek dua kali. Kode izin hanya
  // boleh dipakai sekali, jadi pengiriman kedua dicegah.
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current || !parsed.success || !code) return;
    sent.current = true;
    const marketplace = parsed.data;
    connect.mutate(
      { marketplace, code },
      {
        onSuccess: () => {
          showToast('success', `${MARKETPLACE_LABELS[marketplace]} terhubung.`);
          navigate(`/marketplace?toko=${marketplace}`, { replace: true });
        },
      },
    );
  }, [parsed, code, connect, navigate, showToast]);

  const invalid = !parsed.success || !code;

  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      {invalid || connect.isError ? (
        <div className="flex w-full max-w-md flex-col gap-4">
          <ActionError
            error={
              connect.isError
                ? connect.error
                : new Error('Alamat ini tidak membawa kode izin. Ulangi dari halaman Marketplace.')
            }
          />
          <Link to="/marketplace" className="text-small font-medium text-green-700 underline">
            Kembali ke Marketplace
          </Link>
        </div>
      ) : (
        <>
          <LoaderCircle size={28} aria-hidden className="animate-spin text-green-700" />
          <p className="text-body font-medium">Menghubungkan toko…</p>
        </>
      )}
    </div>
  );
}
