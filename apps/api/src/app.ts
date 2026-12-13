import { APP_NAME } from '@uist/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createAdapterResolver } from './adapters';
import { simulatorRoutes } from './adapters/simulator/simulator.routes';
import type { WebhookDelivery } from './adapters/simulator/webhook';
import type { Db } from './db/client';
import { type AppEnv, type AuthOptions, createAuthMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/error-handler';
import { authRoutes, ensureProfileMiddleware } from './modules/auth/auth.routes';
import { billingRoutes } from './modules/billing/billing.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { inventoryRoutes, movementsRoutes } from './modules/inventory/inventory.routes';
import { connectionsRoutes } from './modules/marketplace/connections.routes';
import { listingsRoutes } from './modules/marketplace/listings.routes';
import { categoriesRoutes } from './modules/products/categories.routes';
import { productImageRoutes, uploadRoutes } from './modules/products/images.routes';
import { productsRoutes } from './modules/products/products.routes';
import { syncRoutes, webhookRoutes } from './modules/sync/sync.routes';

export type AppDeps = {
  webOrigin: string;
  db: Db;
  auth: AuthOptions;
};

// App dibuat lewat fungsi (bukan langsung dijalankan) supaya test bisa
// memanggil route tanpa membuka port jaringan, dan bisa memberi database
// serta kunci verifikasi sendiri.
export function createApp(deps: AppDeps) {
  const app = new Hono();

  app.use('*', cors({ origin: deps.webOrigin }));
  app.onError(errorHandler);

  const adapters = createAdapterResolver({ db: deps.db, webOrigin: deps.webOrigin });

  app.get('/health', (c) => c.json({ status: 'ok', app: APP_NAME }));

  // Foto produk yang diunggah, tanpa login (lihat images.routes.ts).
  app.route('/uploads', uploadRoutes(deps.db));

  // Webhook pesanan dari marketplace, tanpa login (lihat sync.routes.ts).
  app.route('/webhooks', webhookRoutes(deps.db, adapters));

  // Simulator mengirim webhook ke endpoint di atas lewat app.request():
  // request diproses route, parser, dan error handler yang sama dengan
  // webhook marketplace asli, tanpa lewat jaringan dan tanpa perlu tahu
  // alamat server.
  const deliverWebhook: WebhookDelivery = async (marketplace, payload) => {
    const res = await app.request(`/webhooks/${marketplace}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { status: res.status, body: await res.json() };
  };

  // Semua route di bawah /api wajib login.
  const api = new Hono<AppEnv>()
    .use(createAuthMiddleware(deps.auth), ensureProfileMiddleware(deps.db))
    .route('/me', authRoutes(deps.db))
    .route('/billing', billingRoutes(deps.db))
    .route('/dashboard', dashboardRoutes(deps.db))
    .route('/categories', categoriesRoutes(deps.db))
    .route('/products', productsRoutes(deps.db))
    .route('/products', productImageRoutes(deps.db))
    .route('/products', inventoryRoutes(deps.db, adapters))
    .route('/movements', movementsRoutes(deps.db))
    .route('/connections', connectionsRoutes(deps.db, adapters))
    .route('/', listingsRoutes(deps.db, adapters))
    .route('/', syncRoutes(deps.db, adapters))
    // Marketplace tiruan. Untuk prototype selalu aktif, karena semua
    // marketplace dilayani simulator.
    .route('/simulator', simulatorRoutes(deps.db, deps.webOrigin, deliverWebhook));

  app.route('/api', api);

  return app;
}
