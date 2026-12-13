import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { useInView } from '../../lib/use-in-view';

type RevealProps = {
  children: ReactNode;
  className?: string;
  // "rise": seluruh isi muncul pudar dan naik. "none": hanya memberi tanda
  // data-shown, gerakannya diatur per elemen lewat utility reveal-item.
  effect?: 'rise' | 'none';
};

/*
 * Isi seksi muncul satu kali saat pertama terlihat (docs/07). Dengan reduce
 * motion, kelas geraknya tidak berlaku sehingga isi langsung tampil.
 * data-shown dipakai anak yang ingin mulai bergerak di saat yang sama.
 */
export function Reveal({ children, className, effect = 'rise' }: RevealProps) {
  const [ref, shown] = useInView<HTMLDivElement>({
    once: true,
    rootMargin: '0px 0px -80px 0px',
  });

  return (
    <div
      ref={ref}
      data-shown={shown}
      className={cx(
        effect === 'rise' &&
          'motion-ok:transition-[opacity,translate] motion-ok:duration-700 motion-ok:ease-enter',
        effect === 'rise' && !shown && 'motion-ok:translate-y-6 motion-ok:opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
