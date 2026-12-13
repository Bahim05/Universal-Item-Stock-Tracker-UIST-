import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { TableCard } from './TableCard';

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
  // Isi satu baris untuk layar HP (di bawah 768 px).
  renderCard: (row: T) => ReactNode;
  caption: string;
  empty: ReactNode;
  // Pencarian atau filter yang menyatu dengan tabel dalam satu kartu.
  toolbar?: ReactNode;
  // Keterangan di bawah tabel, misalnya jumlah yang ditampilkan.
  footer?: ReactNode;
  // Baris yang baru berubah diberi sorotan yang memudar.
  flashKeys?: ReadonlySet<string>;
};

// Satu data, dua bentuk: tabel di desktop dan daftar di HP. Keduanya ada di
// halaman, dan CSS memilih mana yang tampil. Ini lebih sederhana daripada
// membaca lebar layar di JavaScript.
export function ResponsiveTable<T>({
  rows,
  columns,
  getKey,
  renderCard,
  caption,
  empty,
  toolbar,
  footer,
  flashKeys,
}: ResponsiveTableProps<T>) {
  if (rows.length === 0) {
    return <TableCard toolbar={toolbar}>{empty}</TableCard>;
  }

  return (
    <TableCard toolbar={toolbar} footer={footer}>
      {/* Kalau layar sedang terlalu sempit, tabel digulir ke samping, bukan terpotong. */}
      <div className="hidden overflow-x-auto px-4 pt-3 pb-1 md:block md:px-5">
        {/* border-separate supaya pita judul kolom bisa bersudut bulat. */}
        <table className="w-full min-w-[600px] border-separate border-spacing-0 text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cx(
                    'h-10 bg-mist-50 px-2 text-caption font-medium whitespace-nowrap text-ink-500 xl:px-3',
                    'first:rounded-l-md first:pl-4 last:rounded-r-md last:pr-4',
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
                    'h-16 transition-colors duration-150 hover:bg-mist-50 [&:last-child>td]:border-b-0',
                    flashKeys?.has(key) && 'animate-row-flash',
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cx(
                        'border-b border-line px-2 py-2 align-middle text-small first:pl-4 last:pr-4 xl:px-3',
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

      <ul aria-label={caption} className="flex flex-col divide-y divide-line px-4 md:hidden">
        {rows.map((row) => {
          const key = getKey(row);
          return (
            <li key={key} className={cx('py-4', flashKeys?.has(key) && 'animate-row-flash')}>
              {renderCard(row)}
            </li>
          );
        })}
      </ul>
    </TableCard>
  );
}
