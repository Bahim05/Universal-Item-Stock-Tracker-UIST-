import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Category,
  Connection,
  Product,
  ProductCreateInput,
  ProductListItem,
  ProductListing,
  ProductUpdateInput,
  RetryResult,
  StockAdjustmentInput,
  StockMovement,
} from '@uist/shared';
import { api } from '../../lib/api';
import { LIVE_REFRESH_MS } from '../../lib/query-client';

/*
 * Semua panggilan API untuk produk, kategori, dan stok. Setiap data punya
 * "kunci cache" (query key). Setelah aksi yang mengubah data, kunci yang
 * terdampak ditandai usang (invalidate), lalu TanStack Query mengambil
 * ulang datanya. Itulah cara layar selalu sesuai database tanpa Realtime.
 */

export const keys = {
  products: ['products'] as const,
  product: (id: string) => ['product', id] as const,
  listings: (id: string) => ['product', id, 'listings'] as const,
  productMovements: (id: string) => ['product', id, 'movements'] as const,
  categories: ['categories'] as const,
  connections: ['connections'] as const,
};

const json = (body: unknown) => JSON.stringify(body);

// Perubahan stok memengaruhi banyak layar: daftar produk, detail produk,
// stok di toko marketplace, Riwayat Stok, dan Dasbor. Semuanya diambil ulang.
export function invalidateStock(queryClient: QueryClient) {
  for (const queryKey of [
    ['products'],
    ['product'],
    ['movements'],
    ['connection'],
    ['dashboard'],
  ]) {
    queryClient.invalidateQueries({ queryKey });
  }
}

export function useProducts() {
  return useQuery({
    queryKey: keys.products,
    queryFn: () => api<ProductListItem[]>('/api/products'),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: keys.product(id),
    queryFn: () => api<Product>(`/api/products/${id}`),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useProductListings(id: string) {
  return useQuery({
    queryKey: keys.listings(id),
    queryFn: () => api<ProductListing[]>(`/api/products/${id}/listings`),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useProductMovements(id: string) {
  return useQuery({
    queryKey: keys.productMovements(id),
    queryFn: () => api<StockMovement[]>(`/api/products/${id}/movements`),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: keys.categories,
    queryFn: () => api<Category[]>('/api/categories'),
  });
}

export function useConnections() {
  return useQuery({
    queryKey: keys.connections,
    queryFn: () => api<Connection[]>('/api/connections'),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      api<Category>('/api/categories', { method: 'POST', body: json({ name }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.categories }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api<Category>(`/api/categories/${id}`, { method: 'PATCH', body: json({ name }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.categories }),
  });
}

// Produk di kategori yang dihapus menjadi tanpa kategori (ON DELETE SET
// NULL), jadi daftar produk ikut diambil ulang.
export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<null>(`/api/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.categories });
      queryClient.invalidateQueries({ queryKey: keys.products });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductCreateInput) =>
      api<Product>('/api/products', { method: 'POST', body: json(input) }),
    onSuccess: () => invalidateStock(queryClient),
  });
}

// Unggah (blob berisi gambar) atau hapus (null) foto produk.
export function useProductImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, blob }: { productId: string; blob: Blob | null }) =>
      api<Product>(
        `/api/products/${productId}/image`,
        blob
          ? { method: 'PUT', body: blob, headers: { 'Content-Type': blob.type } }
          : { method: 'DELETE' },
      ),
    onSuccess: () => invalidateStock(queryClient),
  });
}

export function useUpdateProduct(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductUpdateInput) =>
      api<Product>(`/api/products/${id}`, { method: 'PATCH', body: json(input) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.products });
      queryClient.invalidateQueries({ queryKey: keys.product(id) });
      queryClient.invalidateQueries({ queryKey: ['movements'] });
    },
  });
}

export function useDeleteProduct(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>(`/api/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidateStock(queryClient);
      // Kuota produk tertaut bisa berkurang.
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });
}

export function useAdjustStock(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StockAdjustmentInput) =>
      api<StockMovement>(`/api/products/${id}/stock`, { method: 'POST', body: json(input) }),
    onSuccess: () => invalidateStock(queryClient),
  });
}

export function useRetryListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (listingId: string) =>
      api<RetryResult>(`/api/listings/${listingId}/retry`, { method: 'POST' }),
    onSuccess: () => invalidateStock(queryClient),
  });
}

export function useUnlinkListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (listingId: string) =>
      api<null>(`/api/listings/${listingId}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidateStock(queryClient);
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });
}
