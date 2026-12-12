import { getEnv } from './env';
import { supabase } from './supabase';

const { VITE_API_URL } = getEnv();

// Error dari API dalam bentuk yang sama dengan error handler backend:
// { error, code?, fields? }. `code` dipakai untuk keputusan (misalnya
// QUOTA_EXCEEDED), `message` untuk ditampilkan ke pengguna.
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ErrorBody = { error?: string; code?: string; fields?: Record<string, string[]> };

/*
 * Memanggil API UIST dengan token login pengguna. Token diambil dari sesi
 * Supabase di setiap panggilan, karena supabase-js bisa memperbaruinya
 * kapan saja di belakang layar.
 *
 * Tipe balasan (T) ditulis oleh pemanggil, misalnya api<BillingSummary>().
 * TypeScript tidak memeriksa isi balasan saat app berjalan, jadi tipe
 * itu harus sama dengan yang benar-benar dikirim backend.
 */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  let res: Response;
  try {
    res = await fetch(`${VITE_API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(
      'Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.',
      0,
    );
  }

  const body: unknown = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const err = (body ?? {}) as ErrorBody;
    throw new ApiError(
      err.error ?? 'Terjadi kesalahan di server. Coba lagi.',
      res.status,
      err.code,
      err.fields,
    );
  }

  return body as T;
}
