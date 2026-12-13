import { type ReactNode, useEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx';

type RevealProps = { children: ReactNode; className?: string };

/*
 * Isi seksi muncul pudar dan naik sedikit, satu kali, saat pertama terlihat
 * (docs/07). IntersectionObserver adalah API browser yang memberi tahu kapan
 * sebuah elemen masuk layar, tanpa perlu menghitung posisi scroll sendiri.
 * Dengan reduce motion, kelas geraknya tidak berlaku sehingga isi langsung
 * tampil. data-shown dipakai anak yang ingin mulai bergerak di saat yang sama.
 */
export function Reveal({ children, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || shown) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setShown(true);
      },
      { rootMargin: '0px 0px -80px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <div
      ref={ref}
      data-shown={shown}
      className={cx(
        'group/reveal motion-ok:transition-[opacity,translate] motion-ok:duration-500 motion-ok:ease-enter',
        !shown && 'motion-ok:translate-y-4 motion-ok:opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
