import { QUOTA_EXCEEDED } from '@uist/shared';

// Error yang sengaja dilempar service ketika permintaan tidak bisa
// dipenuhi. Error handler mengubahnya menjadi respons HTTP dengan status
// dan pesan ini. Error lain dianggap bug dan dibalas 500.
// `code` opsional, untuk error yang perlu dikenali frontend tanpa membaca
// pesannya (misalnya kuota habis).
export class AppError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (message: string) => new AppError(404, message);
export const conflict = (message: string) => new AppError(409, message);
export const quotaExceeded = (message: string) => new AppError(403, message, QUOTA_EXCEEDED);
