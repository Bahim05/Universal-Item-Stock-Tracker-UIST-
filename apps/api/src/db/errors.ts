// Drizzle membungkus error PostgreSQL di `cause`, jadi kode error dicari
// di objek itu sendiri dan di cause-nya.
function pgErrorCode(err: unknown): string | undefined {
  for (let current: unknown = err; current instanceof Error; current = current.cause) {
    if ('code' in current && typeof current.code === 'string') {
      return current.code;
    }
  }
  return undefined;
}

// 23505 = unique_violation, misalnya SKU yang sama untuk pengguna yang sama.
export function isUniqueViolation(err: unknown): boolean {
  return pgErrorCode(err) === '23505';
}
