import { PLANS, type PlanDefinition } from '@uist/shared';
import { Check, Minus } from 'lucide-react';
import { cx } from '../../lib/cx';
import { formatNumber } from '../../lib/format';
import { FEATURED_PLAN, formatPrice } from '../../lib/plans';

type Row = {
  label: string;
  // Belum dibuat di prototype (docs/02, FR-14 sampai FR-16).
  later?: boolean;
  value: (plan: PlanDefinition) => string | boolean;
};

const ROWS: Row[] = [
  { label: 'Harga per bulan', value: (p) => formatPrice(p.priceMonthly) },
  {
    label: 'Produk tertaut',
    value: (p) =>
      p.maxLinkedProducts === null ? 'Tak terbatas' : formatNumber(p.maxLinkedProducts),
  },
  {
    label: 'Toko marketplace',
    value: (p) => (p.maxConnections === null ? 'Semua' : formatNumber(p.maxConnections)),
  },
  {
    label: 'Riwayat stok',
    value: (p) => (p.historyDays === null ? 'Penuh' : `${formatNumber(p.historyDays)} hari`),
  },
  { label: 'Sinkronisasi stok otomatis', value: () => true },
  { label: 'Stok masuk dan keluar', value: () => true },
  { label: 'Notifikasi email', later: true, value: (p) => p.hasEmailNotification },
  { label: 'Notifikasi WhatsApp', later: true, value: (p) => p.hasWhatsappNotification },
  { label: 'Impor seluruh toko', later: true, value: (p) => p.canImportAll },
  { label: 'Laporan penjualan', later: true, value: (p) => p.hasSalesReport },
];

// Tabel perbandingan paket, dibangun dari PLANS yang sama dengan kartu harga.
// Di layar sempit digulir ke samping dengan kolom nama fitur tetap terlihat.
export function PlanComparison() {
  return (
    <div className="overflow-x-auto bg-paper shadow-card">
      <table className="w-full min-w-[540px] border-collapse text-small sm:min-w-[640px]">
        <caption className="sr-only">Perbandingan fitur tiap paket</caption>
        <thead>
          <tr className="bg-green-900 text-white">
            <th
              scope="col"
              className="sticky left-0 w-36 bg-green-900 p-3 text-left text-body font-semibold sm:w-auto sm:p-4"
            >
              Fitur
            </th>
            {PLANS.map((plan) => (
              <th
                key={plan.code}
                scope="col"
                className={cx(
                  'p-3 text-center text-body font-semibold sm:p-4',
                  plan.code === FEATURED_PLAN && 'bg-lime-300 text-green-950',
                )}
              >
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="group border-b border-line last:border-b-0">
              <th
                scope="row"
                className="sticky left-0 bg-paper p-3 text-left font-medium group-hover:bg-mint-100 sm:p-4"
              >
                {row.label}
                {row.later && <span className="font-normal text-ink-500"> (menyusul)</span>}
              </th>
              {PLANS.map((plan) => {
                const value = row.value(plan);
                return (
                  <td
                    key={plan.code}
                    className={cx(
                      'p-3 text-center group-hover:bg-mint-100 sm:p-4',
                      plan.code === FEATURED_PLAN && 'bg-lime-100',
                    )}
                  >
                    {typeof value === 'string' ? (
                      <span className="font-medium">{value}</span>
                    ) : value ? (
                      <>
                        <Check size={18} aria-hidden className="mx-auto text-green-700" />
                        <span className="sr-only">Ya</span>
                      </>
                    ) : (
                      <>
                        <Minus size={18} aria-hidden className="mx-auto text-line-strong" />
                        <span className="sr-only">Tidak</span>
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
