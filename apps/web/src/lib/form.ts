import type { FormEvent } from 'react';

export type FieldErrors = Record<string, string>;

// Mengambil pesan pertama untuk setiap field dari daftar error Zod.
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

// Membaca semua isian teks form sebagai objek { namaField: nilai }.
export function readForm(event: FormEvent<HTMLFormElement>): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of new FormData(event.currentTarget)) {
    if (typeof value === 'string') values[key] = value;
  }
  return values;
}

// Menghapus pesan error sebuah field begitu field itu diubah lagi.
export function withoutField(errors: FieldErrors, name: string): FieldErrors {
  if (!(name in errors)) return errors;
  const { [name]: _removed, ...rest } = errors;
  return rest;
}
