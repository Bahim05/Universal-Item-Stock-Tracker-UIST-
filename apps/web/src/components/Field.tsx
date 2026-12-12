import { ChevronDown, type LucideIcon } from 'lucide-react';
import { type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, useId } from 'react';
import { cx } from '../lib/cx';

// Kelas bersama input dan select. Garis line-strong punya kontras 3,4:1
// terhadap putih, batas minimal untuk tepi kontrol yang bisa diisi.
const controlClasses = cx(
  'h-11 w-full rounded-md border bg-paper text-body text-ink-900',
  'placeholder:text-ink-500 transition-[border-color,box-shadow] duration-150 ease-standard',
  'focus:border-green-700 focus:ring-3 focus:ring-green-700/15 focus:outline-none',
  'disabled:cursor-not-allowed disabled:bg-ivory-50 disabled:text-ink-500',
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
  ...rest
}: TextFieldProps) {
  const id = useId();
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
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          className={cx(
            controlClasses,
            Icon ? 'pr-3.5 pl-10' : 'px-3.5',
            error ? 'border-danger' : 'border-line-strong',
            className,
          )}
          {...rest}
        />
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
