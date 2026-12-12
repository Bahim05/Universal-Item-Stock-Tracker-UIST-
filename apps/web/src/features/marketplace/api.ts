import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Connection,
  LinkListingInput,
  Marketplace,
  ProductListing,
  ShopItem,
  SimulatedOrderResult,
  SimulateOrderInput,
} from '@uist/shared';
import { api } from '../../lib/api';
import { LIVE_REFRESH_MS } from '../../lib/query-client';
import { invalidateStock, keys } from '../products/api';

// Panggilan API untuk koneksi toko, barang toko, tautan listing, dan
// simulator. Kunci ['connection', id, 'items'] ikut diambil ulang setiap
// stok berubah (lihat invalidateStock), karena stok toko ikut berubah.

export const shopItemsKey = (connectionId: string) =>
  ['connection', connectionId, 'items'] as const;

const json = (body: unknown) => JSON.stringify(body);

export function useShopItems(connectionId: string | undefined) {
  return useQuery({
    queryKey: shopItemsKey(connectionId ?? ''),
    queryFn: () => api<ShopItem[]>(`/api/connections/${connectionId}/items`),
    enabled: Boolean(connectionId),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

// Langkah 1 menghubungkan toko: meminta alamat halaman izin marketplace.
export function useAuthorizeShop() {
  return useMutation({
    mutationFn: (marketplace: Marketplace) =>
      api<{ url: string }>(`/api/connections/${marketplace}/authorize`, { method: 'POST' }),
  });
}

// Di halaman izin simulator: penjual menekan Izinkan.
export function useSimulatorAllow() {
  return useMutation({
    mutationFn: (marketplace: Marketplace) =>
      api<{ redirectUrl: string }>(`/api/simulator/${marketplace}/authorize`, { method: 'POST' }),
  });
}

// Langkah terakhir: kode dari halaman izin ditukar dengan koneksi toko.
export function useConnectShop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ marketplace, code }: { marketplace: Marketplace; code: string }) =>
      api<Connection>(`/api/connections/${marketplace}/callback`, {
        method: 'POST',
        body: json({ code }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.connections });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });
}

export function useDisconnectShop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (connectionId: string) =>
      api<null>(`/api/connections/${connectionId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.connections });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      invalidateStock(queryClient);
    },
  });
}

export function useLinkListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, ...input }: LinkListingInput & { productId: string }) =>
      api<ProductListing>(`/api/products/${productId}/listings`, {
        method: 'POST',
        body: json(input),
      }),
    onSuccess: () => {
      invalidateStock(queryClient);
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });
}

export function useSimulateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ marketplace, ...input }: SimulateOrderInput & { marketplace: Marketplace }) =>
      api<SimulatedOrderResult>(`/api/simulator/${marketplace}/orders`, {
        method: 'POST',
        body: json(input),
      }),
    onSuccess: () => invalidateStock(queryClient),
  });
}
