import { APP_NAME } from '@uist/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';

// App dibuat lewat fungsi (bukan langsung dijalankan) supaya test bisa
// memanggil route tanpa membuka port jaringan.
export function createApp(options: { webOrigin: string }) {
  const app = new Hono();

  app.use('*', cors({ origin: options.webOrigin }));

  app.get('/health', (c) => c.json({ status: 'ok', app: APP_NAME }));

  return app;
}
