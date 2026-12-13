import { useEffect, useRef, useState } from 'react';

// Selama apa tanda perubahan ditampilkan, sama dengan animasinya.
const CHANGE_MS = 3200;

export type ValueChange = { delta: number; id: number };

/*
 * Selisih terakhir sebuah angka, misalnya -2 saat stok berkurang karena
 * pesanan. undefined kalau belum pernah berubah atau tandanya sudah hilang.
 * Nilai pertama tidak dianggap perubahan.
 */
export function useValueChange(value: number): ValueChange | undefined {
  const previous = useRef(value);
  const [change, setChange] = useState<ValueChange>();

  useEffect(() => {
    const delta = value - previous.current;
    previous.current = value;
    if (delta !== 0) setChange({ delta, id: Date.now() });
  }, [value]);

  useEffect(() => {
    if (!change) return;
    const timer = window.setTimeout(() => setChange(undefined), CHANGE_MS);
    return () => window.clearTimeout(timer);
  }, [change]);

  return change;
}
