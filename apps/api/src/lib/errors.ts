// Error yang sengaja dilempar service ketika permintaan tidak bisa
// dipenuhi. Error handler mengubahnya menjadi respons HTTP dengan status
// dan pesan ini. Error lain dianggap bug dan dibalas 500.
export class AppError extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (message: string) => new AppError(404, message);
export const conflict = (message: string) => new AppError(409, message);
