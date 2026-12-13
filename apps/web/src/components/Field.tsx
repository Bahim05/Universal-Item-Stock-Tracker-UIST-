import { ChevronDown, Eye, EyeOff, type LucideIcon } from 'lucide-react';
import {
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useId,
  useRef,
  useState,
} from 'react';
import { cx } from '../lib/cx';
import { formatDate } from '../lib/format';

// Kelas bersama input dan select. Garis line-strong punya kontras 3,4:1
// terhadap putih, batas minimal untuk tepi kontrol yang bisa diisi.
const controlClasses = cx(
  'h-11 w-full rounded-md border bg-paper text-body text-ink-900',
  'placeholder:text-ink-500 transition-[border-color,box-shadow] duration-150 ease-standard',
  'focus:border-green-700 focus:ring-3 focus:ring-green-700/15 focus:outline-none',
  'disabled:cursor-not-allowed disabled:bg-mist-50 disabled:text-ink-500',
);

type FieldShellProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  children: ReactNode;
};

// Label di atas, keterangan atau pesan error di bawah. Pesan error
// menggantikan keterangan supaya tidak ada dua teks bertumpuk.
function FieldShell({ id, label, hint, error, hideLabel, children }: FieldShellProps) {
  const message = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={cx('text-small font-medium text-ink-900', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      {children}
      {message && (
        <p
          id={`${id}-message`}
          className={cx('text-small', error ? 'text-danger' : 'text-ink-500')}
        >
          {message}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  icon?: LucideIcon;
};

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  icon: Icon,
  className,
  type,
  ...rest
}: TextFieldProps) {
  const id = useId();
  // Kolom password punya tombol mata untuk memeriksa ketikan.
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} hideLabel={hideLabel}>
      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-500"
          />
        )}
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          className={cx(
            controlClasses,
            Icon ? 'pl-10' : 'pl-3.5',
            isPassword ? 'pr-12' : 'pr-3.5',
            error ? 'border-danger' : 'border-line-strong',
            className,
          )}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Sembunyikan password' : 'Tampilkan password'}
            title={revealed ? 'Sembunyikan password' : 'Tampilkan password'}
            className="absolute top-1/2 right-0.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-sm text-ink-500 transition-colors duration-150 hover:text-ink-900"
          >
            {revealed ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        )}
      </div>
    </FieldShell>
  );
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
};

// Memakai <select> bawaan browser: di HP otomatis muncul pemilih asli
// sistem operasi yang sudah dikenal pengguna.
export function SelectField({
  label,
  hint,
  error,
  hideLabel,
  className,
  children,
  ...rest
}: SelectFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} hideLabel={hideLabel}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          className={cx(
            controlClasses,
            'appearance-none pr-10 pl-3.5',
            error ? 'border-danger' : 'border-line-strong',
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          size={18}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-500"
        />
      </div>
    </FieldShell>
  );
}

type DateFieldProps = {
  // Kata pertama label menjadi awalan setelah terisi, misalnya "Dari".
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
};

/*
 * Kolom tanggal yang menampilkan namanya sendiri ("Dari tanggal") dan
 * tanggal terpilih dalam bahasa Indonesia, bukan format bawaan browser
 * mm/dd/yyyy. Input date aslinya tetap dipakai, jadi kalender bawaan dan
 * pengetikan lewat keyboard tetap berfungsi: saat difokus, teks asli tampil.
 */
export function DateField({ label, value, min, max, onChange }: DateFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const prefix = label.split(' ')[0];

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        // Klik di mana saja membuka kalender, bukan hanya ikonnya.
        onClick={() => {
          try {
            inputRef.current?.showPicker();
          } catch {
            // Browser lama: kalender tetap bisa dibuka lewat ikonnya.
          }
        }}
        className={cx(
          controlClasses,
          'peer border-line-strong px-3.5 text-transparent focus:text-ink-900',
        )}
      />
      <span
        aria-hidden
        className={cx(
          'pointer-events-none absolute inset-y-0 left-3.5 flex items-center whitespace-nowrap peer-focus:hidden',
          value ? 'text-ink-900' : 'text-ink-500',
        )}
      >
        {value ? `${prefix} ${formatDate(value)}` : label}
      </span>
    </div>
  );
}
