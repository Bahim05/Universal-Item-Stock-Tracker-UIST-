import { useInView } from './use-in-view';
import { usePrefersReducedMotion } from './use-reduced-motion';

// Peragaan hanya berjalan sendiri kalau terlihat di layar dan pengguna tidak
// meminta gerak dikurangi. Kembaliannya: ref untuk elemennya dan statusnya.
export function useLive<T extends Element>({ rootMargin }: { rootMargin?: string } = {}) {
  const [ref, inView] = useInView<T>({ rootMargin });
  const reduceMotion = usePrefersReducedMotion();
  return [ref, inView && !reduceMotion] as const;
}
