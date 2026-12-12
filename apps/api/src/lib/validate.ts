import { idSchema } from '@uist/shared';
import type { Context } from 'hono';
import type { z } from 'zod';
import { AppError } from './errors';

// Membaca body JSON lalu memvalidasinya. Kalau skema tidak cocok, Zod
// melempar ZodError yang diubah menjadi 400 oleh error handler.
export async function parseJson<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new AppError(400, 'Body request harus berupa JSON');
  }
  return schema.parse(body);
}

export function parseQuery<T extends z.ZodType>(c: Context, schema: T): z.infer<T> {
  return schema.parse(c.req.query());
}

// ID di URL dicek dulu supaya teks acak tidak sampai ke PostgreSQL dan
// berakhir sebagai error 500.
export function parseIdParam(c: Context, name = 'id'): string {
  return idSchema.parse(c.req.param(name));
}
