// Menggabungkan nama kelas dan membuang yang kosong. Cukup untuk kebutuhan
// app ini, jadi tidak perlu library seperti clsx.
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
