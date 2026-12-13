import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

// true kalau pengguna meminta gerak dikurangi di pengaturan sistemnya.
// useSyncExternalStore menjaga nilainya tetap mengikuti perubahan pengaturan
// tanpa perlu memuat ulang halaman.
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}
