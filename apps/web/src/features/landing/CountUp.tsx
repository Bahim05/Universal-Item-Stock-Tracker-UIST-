import NumberFlow, { NumberFlowElement } from '@number-flow/react';
import { formatNumber } from '../../lib/format';
import { useInView } from '../../lib/use-in-view';

const { transformTiming } = NumberFlowElement.defaultProps;

/*
 * Angka yang digitnya berputar naik saat pertama terlihat. NumberFlow
 * langsung menampilkan angka akhirnya kalau reduce motion aktif. Teks biasa
 * disediakan untuk pembaca layar dan salin teks.
 */
export function CountUp({ value, prefix = '' }: { value: number; prefix?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>({ once: true });

  return (
    <span ref={ref}>
      <span aria-hidden>
        <NumberFlow
          value={inView ? value : 0}
          locales="id-ID"
          prefix={prefix}
          transformTiming={{ ...transformTiming, duration: 1400 }}
        />
      </span>
      <span className="sr-only">{`${prefix}${formatNumber(value)}`}</span>
    </span>
  );
}
