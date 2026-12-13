import type { PlanCode } from './schemas';

// Kode di body error 403 saat kuota paket habis. Frontend memakai kode ini,
// bukan isi pesan, untuk memutuskan kapan menampilkan tombol upgrade.
export const QUOTA_EXCEEDED = 'QUOTA_EXCEEDED';

// Paket seperti yang dikirim API. Untuk batas, null berarti tak terbatas
// (history_days null berarti riwayat penuh).
export type Plan = {
  id: string;
  code: string;
  name: string;
  priceMonthly: number;
  maxLinkedProducts: number | null;
  maxConnections: number | null;
  historyDays: number | null;
  canImportAll: boolean;
  hasEmailNotification: boolean;
  hasWhatsappNotification: boolean;
  hasSalesReport: boolean;
};

// Isi paket sebelum tersimpan di database (belum punya id).
export type PlanDefinition = Omit<Plan, 'id' | 'code'> & { code: PlanCode };

// Nilai paket dari docs/01-product.md. Satu sumber untuk seed database dan
// kartu harga di landing page, supaya angkanya tidak pernah berbeda.
export const PLANS: readonly PlanDefinition[] = [
  {
    code: 'free',
    name: 'Gratis',
    priceMonthly: 0,
    maxLinkedProducts: 10,
    maxConnections: 2,
    historyDays: 7,
    canImportAll: false,
    hasEmailNotification: false,
    hasWhatsappNotification: false,
    hasSalesReport: false,
  },
  {
    code: 'starter',
    name: 'Starter',
    priceMonthly: 49_000,
    maxLinkedProducts: 50,
    maxConnections: 2,
    historyDays: 30,
    canImportAll: false,
    hasEmailNotification: true,
    hasWhatsappNotification: false,
    hasSalesReport: false,
  },
  {
    code: 'basic',
    name: 'Basic',
    priceMonthly: 79_000,
    maxLinkedProducts: 150,
    maxConnections: 3,
    historyDays: null,
    canImportAll: false,
    hasEmailNotification: true,
    hasWhatsappNotification: false,
    hasSalesReport: false,
  },
  {
    code: 'pro',
    name: 'Pro',
    priceMonthly: 149_000,
    maxLinkedProducts: null,
    maxConnections: null,
    historyDays: null,
    canImportAll: true,
    hasEmailNotification: true,
    hasWhatsappNotification: true,
    hasSalesReport: true,
  },
];

// Paket aktif dan pemakaiannya. Batasnya dibaca dari `plan`.
export type BillingSummary = {
  plan: Plan;
  usage: {
    linkedProducts: number;
    connections: number;
  };
};

// Profil pengguna seperti yang dikirim GET /api/me.
export type Me = {
  id: string;
  fullName: string;
  businessName: string;
  plan: Plan;
};
