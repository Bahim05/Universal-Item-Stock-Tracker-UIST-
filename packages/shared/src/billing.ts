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
