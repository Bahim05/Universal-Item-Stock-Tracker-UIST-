// Memanggil Admin API Supabase Auth dengan secret key. Dipakai seed (akun
// demo) dan test (pengguna uji). Memakai `fetch` bawaan Node supaya tidak
// perlu library tambahan.
export async function authAdmin(
  config: { supabaseUrl: string; secretKey: string },
  path: string,
  init: RequestInit,
): Promise<unknown> {
  const res = await fetch(`${config.supabaseUrl}/auth/v1/admin${path}`, {
    ...init,
    headers: { apikey: config.secretKey, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    throw new Error(
      `Supabase Auth ${init.method ?? 'GET'} ${path} gagal: ${res.status} ${await res.text()}`,
    );
  }
  // DELETE membalas body kosong di sebagian versi Auth.
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
