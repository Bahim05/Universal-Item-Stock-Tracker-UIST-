import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BillingSummary, Plan, PlanCode } from '@uist/shared';
import { Check, Info } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadError } from '../../components/LoadError';
import { Skeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { cx } from '../../lib/cx';
import { formatNumber } from '../../lib/format';
import { billingQueryKey } from '../layout/AppLayout';

// Paket yang ditonjolkan dengan kartu gelap dan tombol limau: paket
// berbayar termurah, langkah pertama yang wajar setelah kuota Gratis habis.
const FEATURED_PLAN: PlanCode = 'starter';

const SIMULATION_NOTE = 'Simulasi upgrade, belum ada pembayaran';

// Marketplace yang dilayani simulator: Shopee dan Tokopedia.
const SIMULATED_SHOPS = 2;

const formatPrice = (price: number) => (price === 0 ? 'Rp0' : `Rp${formatNumber(price)}`);
const limitText = (max: number | null) => (max === null ? 'Tak terbatas' : formatNumber(max));

// Fitur paket untuk teks kartu. Notifikasi, impor, dan laporan belum dibuat
// di prototype (docs/02, FR-14 sampai FR-16), jadi diberi tanda "menyusul"
// supaya kartu tidak menjanjikan fitur yang belum ada.
function planFeatures(plan: Plan): { text: string; later?: boolean }[] {
  const features: { text: string; later?: boolean }[] = [
    {
      text:
        plan.maxLinkedProducts === null
          ? 'Produk tertaut tak terbatas'
          : `${formatNumber(plan.maxLinkedProducts)} produk tertaut`,
    },
    {
      text:
        plan.maxConnections === null
          ? 'Semua marketplace'
          : `${formatNumber(plan.maxConnections)} toko marketplace`,
    },
    {
      text:
        plan.historyDays === null
          ? 'Riwayat stok penuh'
          : `Riwayat stok ${formatNumber(plan.historyDays)} hari`,
    },
    { text: 'Sinkronisasi stok otomatis' },
  ];
  if (plan.hasEmailNotification) features.push({ text: 'Notifikasi email', later: true });
  if (plan.hasWhatsappNotification) features.push({ text: 'Notifikasi WhatsApp', later: true });
  if (plan.canImportAll) features.push({ text: 'Impor seluruh toko', later: true });
  if (plan.hasSalesReport) features.push({ text: 'Laporan penjualan', later: true });
  return features;
}

export function BillingPage() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const billing = useQuery({
    queryKey: billingQueryKey,
    queryFn: () => api<BillingSummary>('/api/billing'),
  });
  const plans = useQuery({
    queryKey: ['plans'],
    queryFn: () => api<Plan[]>('/api/billing/plans'),
    // Daftar paket jarang berubah.
    staleTime: Number.POSITIVE_INFINITY,
  });
  const [downgradeTo, setDowngradeTo] = useState<Plan | null>(null);

  const changePlan = useMutation({
    mutationFn: (planCode: string) =>
      api<BillingSummary>('/api/billing/plan', {
        method: 'POST',
        body: JSON.stringify({ planCode }),
      }),
    onSuccess: (summary) => {
      // Balasan API sudah berisi paket dan pemakaian terbaru, jadi langsung
      // dipakai tanpa menunggu pengambilan ulang.
      queryClient.setQueryData(billingQueryKey, summary);
      // Batas history_days ikut berubah, jadi semua tampilan riwayat
      // diambil ulang.
      for (const queryKey of [['movements'], ['product'], ['dashboard'], ['me']]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  async function choose(plan: Plan) {
    try {
      await changePlan.mutateAsync(plan.code);
      showToast('success', `Paket diganti ke ${plan.name}.`);
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Gagal mengganti paket.');
    } finally {
      setDowngradeTo(null);
    }
  }

  if (billing.isError || plans.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader />
        <LoadError
          error={billing.error ?? plans.error}
          onRetry={() => {
            billing.refetch();
            plans.refetch();
          }}
        />
      </div>
    );
  }

  const current = billing.data?.plan;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader />

      {billing.data ? <CurrentPlan summary={billing.data} /> : <Skeleton className="h-40" />}

      <p className="flex items-start gap-2 rounded-md bg-mist-50 px-4 py-3 text-small text-ink-600 ring-1 ring-line">
        <Info size={16} aria-hidden className="mt-0.5 shrink-0 text-ink-500" />
        Ganti paket di prototype ini hanya simulasi. Paket langsung berganti tanpa pembayaran, dan
        bisa diganti kembali kapan saja.
      </p>

      <section aria-labelledby="plans-title" className="flex flex-col gap-4">
        <h2 id="plans-title" className="text-title font-semibold">
          Pilih paket
        </h2>
        {plans.data && current ? (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {plans.data.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                current={current}
                busy={changePlan.isPending && changePlan.variables === plan.code}
                disabled={changePlan.isPending}
                onChoose={() =>
                  plan.priceMonthly < current.priceMonthly ? setDowngradeTo(plan) : choose(plan)
                }
              />
            ))}
          </ul>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-96" />
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={downgradeTo !== null}
        title={`Pindah ke paket ${downgradeTo?.name ?? ''}?`}
        confirmLabel="Pindah paket"
        loading={changePlan.isPending}
        onConfirm={() => downgradeTo && choose(downgradeTo)}
        onCancel={() => setDowngradeTo(null)}
      >
        Produk dan toko yang sudah tertaut tetap disinkronkan. Kalau pemakaianmu melebihi batas
        paket baru, tautan dan toko baru ditolak sampai pemakaian turun.
        {downgradeTo?.historyDays != null &&
          ` Riwayat stok lebih dari ${downgradeTo.historyDays} hari disembunyikan, tetapi tidak dihapus.`}
      </ConfirmDialog>
    </div>
  );
}

function PageHeader() {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-heading font-semibold">Paket</h1>
      <p className="max-w-[60ch] text-small text-ink-500">
        Paket menentukan berapa produk yang bisa ditautkan, berapa toko yang bisa dihubungkan, dan
        seberapa jauh riwayat stok terlihat.
      </p>
    </header>
  );
}

function CurrentPlan({ summary }: { summary: BillingSummary }) {
  const { plan, usage } = summary;
  return (
    <section
      aria-labelledby="current-plan-title"
      className="grid gap-5 rounded-lg border border-line bg-paper p-5 shadow-card md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-8"
    >
      <div className="flex flex-col gap-1">
        <p className="text-small text-ink-500">Paket aktif</p>
        <h2 id="current-plan-title" className="text-heading font-semibold">
          {plan.name}
        </h2>
        <p className="text-small text-ink-600">
          {formatPrice(plan.priceMonthly)} per bulan ·{' '}
          {plan.historyDays === null
            ? 'riwayat stok penuh'
            : `riwayat stok ${plan.historyDays} hari`}
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <UsageBar label="Produk tertaut" used={usage.linkedProducts} max={plan.maxLinkedProducts} />
        <UsageBar
          label="Toko terhubung"
          used={usage.connections}
          max={plan.maxConnections}
          available={SIMULATED_SHOPS}
        />
      </div>
    </section>
  );
}

type UsageBarProps = {
  label: string;
  used: number;
  max: number | null;
  // Jumlah yang memang bisa dipakai saat ini, kalau lebih kecil dari batas
  // paket. Kalau semuanya sudah terpakai, tidak perlu mengajak upgrade.
  available?: number;
};

function UsageBar({ label, used, max, available }: UsageBarProps) {
  const allUsed = available !== undefined && used >= available;
  const ratio = max === null || max === 0 ? 0 : Math.min(used / max, 1);
  const full = !allUsed && max !== null && used >= max;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-small">
        <span className="text-ink-600">{label}</span>
        <span className="font-num tabular-nums">
          <span className={cx('font-semibold', full && 'text-warning')}>{formatNumber(used)}</span>
          <span className="text-ink-500"> dari {limitText(max)}</span>
        </span>
      </div>
      {max !== null && (
        // Bar hanya hiasan; angka di atasnya yang dibaca pembaca layar.
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-green-100">
          <div
            className={cx(
              'h-full rounded-full transition-[width] duration-300 ease-standard',
              full ? 'bg-warning' : 'bg-green-700',
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      )}
      {allUsed && (
        <p className="text-caption text-ink-500">
          Semua marketplace yang tersedia sudah terhubung.
        </p>
      )}
      {/* Kuota penuh bukan error, jadi memakai warna peringatan, bukan merah. */}
      {full && (
        <p className="text-caption text-warning">Batas paket tercapai. Upgrade untuk menambah.</p>
      )}
    </div>
  );
}

type PlanCardProps = {
  plan: Plan;
  current: Plan;
  busy: boolean;
  disabled: boolean;
  onChoose: () => void;
};

function PlanCard({ plan, current, busy, disabled, onChoose }: PlanCardProps) {
  const featured = plan.code === FEATURED_PLAN;
  const isCurrent = plan.id === current.id;
  const isUpgrade = plan.priceMonthly > current.priceMonthly;
  const noteId = `plan-note-${plan.code}`;

  return (
    <li
      className={cx(
        'flex flex-col gap-5 rounded-lg p-5',
        featured ? 'bg-green-900 text-white' : 'border border-line bg-paper shadow-card',
        isCurrent && !featured && 'ring-2 ring-green-700',
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-title font-semibold">{plan.name}</h3>
          {isCurrent ? (
            <span
              className={cx(
                'rounded-full px-2.5 py-0.5 text-caption font-medium',
                featured ? 'bg-green-300 text-green-950' : 'bg-green-100 text-green-700',
              )}
            >
              Paket aktif
            </span>
          ) : (
            featured && (
              <span className="rounded-full bg-green-300 px-2.5 py-0.5 text-caption font-medium text-green-950">
                Disarankan
              </span>
            )
          )}
        </div>
        <p>
          <span className="font-num text-stat font-semibold tabular-nums">
            {formatPrice(plan.priceMonthly)}
          </span>
          <span className={cx('text-small', featured ? 'text-ink-on-dark' : 'text-ink-500')}>
            {' '}
            / bulan
          </span>
        </p>
      </div>

      <ul className="flex flex-1 flex-col gap-2.5 text-small">
        {planFeatures(plan).map((feature) => (
          <li key={feature.text} className="flex items-start gap-2">
            <Check
              size={16}
              aria-hidden
              className={cx('mt-0.5 shrink-0', featured ? 'text-green-300' : 'text-green-700')}
            />
            <span>
              {feature.text}
              {feature.later && (
                <span className={featured ? 'text-ink-on-dark' : 'text-ink-500'}> · menyusul</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2">
        {isCurrent ? (
          <Button variant={featured ? 'inverse' : 'outline'} disabled className="w-full">
            Paket aktif
          </Button>
        ) : (
          <>
            <Button
              variant={featured ? 'inverse' : isUpgrade ? 'primary' : 'outline'}
              className="w-full"
              loading={busy}
              disabled={disabled}
              aria-describedby={noteId}
              onClick={onChoose}
            >
              {isUpgrade ? `Upgrade ke ${plan.name}` : `Pindah ke ${plan.name}`}
            </Button>
            <p
              id={noteId}
              className={cx(
                'text-center text-caption',
                featured ? 'text-ink-on-dark' : 'text-ink-500',
              )}
            >
              {SIMULATION_NOTE}
            </p>
          </>
        )}
      </div>
    </li>
  );
}
