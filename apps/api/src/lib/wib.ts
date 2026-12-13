// Tanggal dan jam menurut WIB (Asia/Jakarta), zona waktu penjual UIST.

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// "2026-12-13": tanggal kalender WIB untuk suatu waktu.
export const wibDate = (date: Date) => dayFormat.format(date);

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

// Waktu pada jam tertentu WIB di tanggal `day`. WIB selalu UTC+7.
export function wibTime(day: string, hour: number, minute: number): Date {
  const pad = (n: number) => String(n).padStart(2, '0');
  return new Date(`${day}T${pad(hour)}:${pad(minute)}:00+07:00`);
}
