// Drizzle membungkus error PostgreSQL di `cause`, jadi error asli dicari
// di objek itu sendiri dan di cause-nya.
function findPgError(err: unknown) {
  for (let current: unknown = err; current instanceof Error; current = current.cause) {
    if ('code' in current && typeof current.code === 'string') {
      const constraint =
        'constraint_name' in current && typeof current.constraint_name === 'string'
          ? current.constraint_name
          : undefined;
      return { code: current.code, constraint };
    }
  }
  return undefined;
}

// 23505 = unique_violation, misalnya SKU yang sama untuk pengguna yang sama.
export function isUniqueViolation(err: unknown): boolean {
  return findPgError(err)?.code === '23505';
}

// Nama constraint unik yang dilanggar, untuk tabel yang punya lebih dari
// satu constraint unik dan butuh pesan error berbeda untuk masing-masing.
export function violatedUniqueConstraint(err: unknown): string | undefined {
  const pgError = findPgError(err);
  return pgError?.code === '23505' ? pgError.constraint : undefined;
}
