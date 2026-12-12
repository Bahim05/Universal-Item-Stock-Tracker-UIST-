import { z } from 'zod';

// Skema form login. Hanya dipakai frontend (backend tidak menerima
// password), jadi tidak ditaruh di packages/shared.

const email = z.email('Email tidak valid');

// Minimal 8 karakter sama dengan aturan akun demo di seed.
const password = z
  .string()
  .min(8, 'Password minimal 8 karakter')
  .max(72, 'Password maksimal 72 karakter');

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Password wajib diisi'),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  email,
  password,
});

export const forgotPasswordSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: 'Kedua password tidak sama',
    path: ['confirm'],
  });
