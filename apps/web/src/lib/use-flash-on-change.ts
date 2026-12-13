import { useEffect, useRef, useState } from 'react';

// Sama dengan durasi animate-row-flash di tokens.css.
const FLASH_MS = 1800;

/*
 * Menyorot baris yang baru muncul atau nilainya baru berubah, misalnya stok
 * yang turun karena pesanan masuk dari marketplace (docs/07: sorotan pinus
 * muda yang memudar).
 *
 * `rows` adalah daftar [kunci, nilai]. Pemuatan pertama tidak disorot.
 * Kalau `resetKey` berubah (misalnya filter diganti), daftar dianggap baru
 * dan juga tidak disorot.
 */
export function useFlashOnChange(
  rows: readonly (readonly [key: string, value: string])[] | undefined,
  resetKey = '',
): ReadonlySet<string> {
  const previous = useRef<Map<string, string> | null>(null);
  const previousReset = useRef(resetKey);
  const [flashKeys, setFlashKeys] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!rows) return;
    const current = new Map(rows);
    const before = previous.current;
    const reset = previousReset.current !== resetKey;
    previous.current = current;
    previousReset.current = resetKey;
    if (!before || reset) return;

    const changed = [...current].filter(([key, value]) => before.get(key) !== value);
    if (changed.length === 0) return;
    setFlashKeys(new Set(changed.map(([key]) => key)));
    // Tidak dibatalkan saat efek berjalan lagi, supaya sorotan selalu hilang
    // walaupun data diambil ulang sebelum 1 detik berlalu.
    window.setTimeout(() => setFlashKeys(new Set()), FLASH_MS);
  }, [rows, resetKey]);

  return flashKeys;
}
