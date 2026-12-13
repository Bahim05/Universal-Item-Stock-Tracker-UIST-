import { useEffect, useRef, useState } from 'react';

// Baru dianggap terlihat setelah elemennya naik melewati 70% tinggi layar.
// Untuk peragaan yang tidak boleh mulai saat masih mengintip di tepi bawah.
export const WELL_IN_VIEW = '0px 0px -30% 0px';

type InViewOptions = {
  // true: cukup sekali, setelah itu tetap dianggap terlihat.
  once?: boolean;
  rootMargin?: string;
};

/*
 * Memberi tahu apakah sebuah elemen sedang ada di layar, lewat
 * IntersectionObserver bawaan browser. Dipakai untuk memunculkan isi saat
 * digulir, dan menghentikan peragaan yang tidak sedang dilihat.
 */
export function useInView<T extends Element>({ once = false, rootMargin }: InViewOptions = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) setInView(true);
        else if (!once) setInView(false);
        if (visible && once) observer.disconnect();
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [once, rootMargin]);

  return [ref, inView] as const;
}
