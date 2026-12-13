import { useEffect, useRef, useState } from 'react';

// Lebar elemen yang mengikuti layar. Grafik digambar dalam piksel asli,
// jadi teks dan garisnya tidak ikut mengecil seperti gambar yang diskala.
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}
