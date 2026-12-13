import { useEffect, useState } from 'react';

/*
 * Penghitung langkah untuk peragaan yang berjalan sendiri. Lama tiap langkah
 * diambil dari durations secara berputar, dan angkanya terus naik, jadi
 * pemanggil memakai sisa bagi (step % durations.length). Berhenti selama
 * running false, misalnya saat tidak terlihat atau reduce motion aktif.
 * durations harus nilai tetap (bukan array baru di setiap render).
 */
export function useSteps(durations: readonly number[], running: boolean): number {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => setStep((current) => current + 1),
      durations[step % durations.length],
    );
    return () => window.clearTimeout(timer);
  }, [durations, running, step]);

  return step;
}
