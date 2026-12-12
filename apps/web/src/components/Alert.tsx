import { CircleAlert, CircleCheck, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

type Tone = 'error' | 'success';

const tones: Record<Tone, { icon: LucideIcon; classes: string }> = {
  error: { icon: CircleAlert, classes: 'bg-danger-soft text-danger' },
  success: { icon: CircleCheck, classes: 'bg-success-soft text-success' },
};

// Pesan di dalam halaman atau form, misalnya "Email atau password salah".
// Berbeda dengan notifikasi (Toast), pesan ini tetap terlihat sampai
// keadaannya berubah. role="alert" membuat pembaca layar langsung
// membacakannya.
export function Alert({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { icon: Icon, classes } = tones[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx('flex items-start gap-3 rounded-md px-4 py-3 text-small', classes)}
    >
      <Icon size={18} aria-hidden className="mt-px shrink-0" />
      <div className="text-ink-900">{children}</div>
    </div>
  );
}
