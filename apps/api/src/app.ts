import { APP_NAME } from '@uist/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createAdapterResolver } from './adapters';
import { simulatorRoutes } from './adapters/simulator/simulator.routes';
import type { Db } from './db/client';
import { type AppEnv, type AuthOptions, createAuthMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/error-handler';
import { authRoutes, ensureProfileMiddleware } from './modules/auth/auth.routes';
import { inventoryRoutes } from './modules/inventory/inventory.routes';
import { connectionsRoutes } from './modules/marketplace/connections.routes';
import { listingsRoutes } from './modules/marketplace/listings.routes';
import { categoriesRoutes } from './modules/products/categories.routes';
import { productsRoutes } from './modules/products/products.routes';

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

  // Semua route di bawah /api wajib login.
  const api = new Hono<AppEnv>()
    .use(createAuthMiddleware(deps.auth), ensureProfileMiddleware(deps.db))
    .route('/me', authRoutes(deps.db))
    .route('/categories', categoriesRoutes(deps.db))
    .route('/products', productsRoutes(deps.db))
    .route('/products', inventoryRoutes(deps.db))
    .route('/connections', connectionsRoutes(deps.db, adapters))
    .route('/', listingsRoutes(deps.db, adapters))
    // Marketplace tiruan. Untuk prototype selalu aktif, karena semua
    // marketplace dilayani simulator.
    .route('/simulator', simulatorRoutes(deps.db, deps.webOrigin));

  app.route('/api', api);

  return app;
}
