import { AuthError } from '@supabase/supabase-js';

// Pesan error Supabase Auth berbahasa Inggris. Yang sering muncul
// diterjemahkan berdasarkan kode errornya, bukan isi pesannya, karena kode
// lebih stabil antarversi.
const messages: Record<string, string> = {
  invalid_credentials: 'Email atau password salah.',
  email_not_confirmed: 'Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk email.',
  user_already_exists: 'Email ini sudah terdaftar. Silakan masuk.',
  email_exists: 'Email ini sudah terdaftar. Silakan masuk.',
  weak_password: 'Password terlalu lemah. Pakai minimal 8 karakter dengan huruf dan angka.',
  same_password: 'Password baru tidak boleh sama dengan password lama.',
  over_email_send_rate_limit: 'Terlalu banyak email dikirim. Tunggu beberapa menit lalu coba lagi.',
  over_request_rate_limit: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  signup_disabled: 'Pendaftaran akun baru sedang ditutup.',
};

export function authErrorMessage(error: unknown): string {
  const known = error instanceof AuthError && error.code ? messages[error.code] : undefined;
  if (known) return known;
  // Gagal jaringan dari supabase-js tidak punya kode.
  if (error instanceof AuthError && error.status === 0) {
    return 'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.';
  }
  return 'Terjadi kesalahan. Coba lagi.';
}
