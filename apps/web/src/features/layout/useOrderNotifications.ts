import { useQuery } from '@tanstack/react-query';
import { MARKETPLACE_LABELS, type StockMovementRow } from '@uist/shared';
import { useEffect, useRef } from 'react';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { LIVE_REFRESH_MS } from '../../lib/query-client';

// Cincin penanda di atas latar pinus tua notifikasi. Pinus Tokopedia tidak
// terlihat di sana, jadi dipakai pinus muda.
const markers: Partial<Record<string, string>> = {
  shopee: 'border-chart-1',
  tokopedia: 'border-green-300',
};

// Tanggal hari ini menurut perangkat, format YYYY-MM-DD.
function todayDate() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/*
 * Memberi tahu pesanan baru dari marketplace di halaman mana pun. Pesanan
 * hari ini diambil berkala lewat endpoint Riwayat Stok; yang belum pernah
 * terlihat sejak app dibuka ditampilkan sebagai notifikasi.
 */
export function useOrderNotifications() {
  const showToast = useToast();
  const today = todayDate();
  const orders = useQuery({
    queryKey: ['movements', 'new-orders', today],
    queryFn: () => api<StockMovementRow[]>(`/api/movements?reason=marketplace_order&from=${today}`),
    refetchInterval: LIVE_REFRESH_MS,
  });
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!orders.data) return;
    // Pesanan yang sudah ada saat app dibuka bukan pesanan baru.
    if (!seen.current) {
      seen.current = new Set(orders.data.map((m) => m.id));
      return;
    }
    const known = seen.current;
    const fresh = orders.data.filter((m) => !known.has(m.id));
    if (fresh.length === 0) return;
    for (const movement of fresh) known.add(movement.id);

    // Banyak sekaligus (misalnya setelah tab lama tersembunyi) diringkas.
    if (fresh.length > 2) {
      showToast('order', `${fresh.length} barang dipesan, stok semua toko diperbarui.`, {
        title: 'Pesanan baru',
        marker: 'border-green-300',
      });
      return;
    }
    // Daftar API terbaru dulu; ditampilkan urut kejadian.
    for (const movement of [...fresh].reverse()) {
      const shop = movement.marketplace ? MARKETPLACE_LABELS[movement.marketplace] : 'toko';
      showToast(
        'order',
        `${movement.productName}, ${-movement.delta} buah. Sisa ${movement.balanceAfter}.`,
        {
          title: `Pesanan baru dari ${shop}`,
          marker: markers[movement.marketplace ?? ''] ?? 'border-green-300',
        },
      );
    }
  }, [orders.data, showToast]);
}
