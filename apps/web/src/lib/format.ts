// Format tanggal dan angka untuk teks antarmuka, mengikuti kebiasaan
// Indonesia: "12 Des 2026, 14.05" dan "1.250".

const dateTime = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const timeOnly = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const longDate = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const dateOnly = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const number = new Intl.NumberFormat('id-ID');

// Untuk nilai input tanggal (YYYY-MM-DD). Dibaca sebagai tanggal lokal,
// bukan tengah malam UTC, supaya harinya tidak bergeser.
export function formatDate(value: string): string {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  return dateOnly.format(new Date(year, month - 1, day));
}

// "Minggu, 13 Desember 2026".
export function formatLongDate(date: Date): string {
  return longDate.format(date);
}

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

// Hari ini cukup jamnya, hari lain lengkap dengan tanggal.
export function formatWhen(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay ? `Hari ini, ${timeOnly.format(date)}` : dateTime.format(date);
}

export function formatNumber(value: number): string {
  return number.format(value);
}

// Perubahan stok selalu diberi tanda supaya arah perubahannya jelas.
export function formatDelta(delta: number): string {
  return delta > 0 ? `+${number.format(delta)}` : `−${number.format(Math.abs(delta))}`;
}
