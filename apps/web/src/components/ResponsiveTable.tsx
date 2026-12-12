import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
  // Kelas tambahan untuk header dan sel, misalnya menyembunyikan kolom
  // yang kurang penting di layar sedang: 'hidden lg:table-cell'.
  className?: string;
};

type ResponsiveTableProps<T> = {
  rows: T[];
  columns: Column<T>[];
  getKey: (row: T) => string;
  // Isi satu kartu untuk layar HP (di bawah 768 px).
  renderCard: (row: T) => ReactNode;
  caption: string;
  empty: ReactNode;
  // Baris yang baru berubah diberi sorotan limau yang memudar.
  flashKeys?: ReadonlySet<string>;
};

// Satu data, dua bentuk: tabel di desktop dan daftar kartu di HP. Keduanya
// ada di halaman, dan CSS memilih mana yang tampil. Ini lebih sederhana
// daripada membaca lebar layar di JavaScript.
export function ResponsiveTable<T>({
  rows,
  columns,
  getKey,
  renderCard,
  caption,
  empty,
  flashKeys,
}: ResponsiveTableProps<T>) {
  if (rows.length === 0) {
    return <div className="rounded-lg border border-line bg-paper">{empty}</div>;
  }

  return (
    <>
      {/* Kalau layar sedang terlalu sempit, tabel digulir ke samping, bukan terpotong. */}
      <div className="hidden overflow-x-auto rounded-lg border border-line bg-paper md:block">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-ivory-50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cx(
                    'h-11 px-4 text-caption font-medium text-ink-500 first:pl-5 last:pr-5',
                    col.align === 'right' && 'text-right',
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = getKey(row);
              return (
                <tr
                  key={key}
                  className={cx(
                    'h-16 border-b border-line transition-colors duration-150 last:border-b-0 hover:bg-ivory-50',
                    flashKeys?.has(key) && 'animate-row-flash',
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cx(
                        'px-4 py-3 align-middle text-small first:pl-5 last:pr-5',
                        col.align === 'right' && 'text-right',
                        col.className,
                      )}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul aria-label={caption} className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => {
          const key = getKey(row);
          return (
            <li
              key={key}
              className={cx(
                'rounded-xl border border-line bg-paper p-4',
                flashKeys?.has(key) && 'animate-row-flash',
              )}
            >
              {renderCard(row)}
            </li>
          );
        })}
      </ul>
    </>
  );
}
