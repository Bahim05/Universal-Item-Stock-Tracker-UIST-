import { LoaderCircle, type LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

type Variant =
  | 'primary'
  | 'dark'
  | 'inverse'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'outlineOnDark'
  | 'ghostOnDark';
type Size = 'lg' | 'md' | 'sm';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  loading?: boolean;
};

// Pinus terisi hanya untuk aksi utama di satu layar. Aksi lain memakai
// varian bergaris atau tanpa latar. "inverse" dan varian berakhiran OnDark
// untuk tombol di atas latar pinus tua.
const variantClasses: Record<Variant, string> = {
  primary: 'bg-green-700 text-white hover:bg-green-800',
  dark: 'bg-green-900 text-white hover:bg-green-800',
  inverse: 'bg-white text-green-900 hover:bg-green-100',
  outline: 'border border-line-strong bg-paper text-ink-900 hover:bg-mist-50',
  ghost: 'text-ink-900 hover:bg-green-100',
  danger: 'border border-danger/40 bg-paper text-danger hover:bg-danger-soft',
  outlineOnDark: 'border border-white/40 text-white hover:bg-white/10',
  ghostOnDark: 'text-white hover:bg-white/10',
};

// Tinggi 44 px memenuhi area sentuh minimal. Versi kecil 36 px hanya
// untuk tempat padat seperti baris tabel di desktop. "lg" untuk ajakan
// utama di landing page.
const sizeClasses: Record<Size, string> = {
  lg: 'h-12 gap-2 px-7 text-body',
  md: 'h-11 gap-2 px-5 text-body',
  sm: 'h-9 gap-1.5 px-3.5 text-small',
};

// Gaya tombol yang sama untuk tautan yang tampil sebagai tombol.
export function buttonClassName(
  variant: Variant = 'primary',
  size: Size = 'md',
  className?: string,
): string {
  return cx(
    'inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap',
    'transition-[background-color,border-color,color,transform,translate] duration-150 ease-standard',
    'motion-ok:active:scale-[0.97] motion-ok:active:duration-100',
    'disabled:cursor-not-allowed disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const iconSize = size === 'sm' ? 16 : 18;
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClassName(variant, size, className)}
      {...rest}
    >
      {loading ? (
        <LoaderCircle size={iconSize} aria-hidden className="shrink-0 animate-spin" />
      ) : (
        Icon && <Icon size={iconSize} aria-hidden strokeWidth={2} className="shrink-0" />
      )}
      {children}
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  // Wajib, karena tombol tanpa teks harus tetap punya nama untuk pembaca layar.
  label: string;
};

export function IconButton({
  icon: Icon,
  label,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-sm border border-line bg-paper text-ink-600',
        'transition-[background-color,color,transform] duration-150 ease-standard',
        'hover:bg-mist-50 hover:text-ink-900 motion-ok:active:scale-[0.95]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      <Icon size={16} aria-hidden />
    </button>
  );
}
