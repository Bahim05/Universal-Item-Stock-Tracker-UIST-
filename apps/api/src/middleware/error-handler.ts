import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AppError) {
    return c.json(
      err.code ? { error: err.message, code: err.code } : { error: err.message },
      err.status,
    );
  }
  if (err instanceof ZodError) {
    return c.json(
      {
        error: 'Data yang dikirim tidak valid',
        fields: err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
      },
      400,
    );
  }
  // Dipakai middleware auth untuk 401.
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  console.error(err);
  return c.json({ error: 'Terjadi kesalahan di server' }, 500);
};
