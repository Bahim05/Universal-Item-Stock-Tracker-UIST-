import { useEffect, useRef, useState } from 'react';

/*
 * Menggerakkan sekumpulan angka secara bertahap ke nilai barunya, supaya
 * garis grafik dan irisan pie terlihat naik turun, bukan melompat. Istilah
 * "tween" berarti membuat nilai-nilai antara di setiap frame layar lewat
 * requestAnimationFrame. Kalau reduce motion aktif, langsung ke nilai baru.
 */
export function useTween(target: number[], duration = 900): number[] {
  const [values, setValues] = useState(target);
  const current = useRef(target);
  const key = target.join(',');

  useEffect(() => {
    const to = key.split(',').map(Number);
    const from = current.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || from.length !== to.length) {
      current.current = to;
      setValues(to);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      // Cepat di awal lalu melambat.
      const eased = 1 - (1 - t) ** 3;
      const next = to.map((v, i) => {
        const a = from[i] ?? v;
        return a + (v - a) * eased;
      });
      current.current = next;
      setValues(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key, duration]);

  return values.length === target.length ? values : target;
}
