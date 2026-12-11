import { serve } from '@hono/node-server';
import { createApp } from './app';
import { parseEnv } from './env';

const env = parseEnv(process.env);
const app = createApp({ webOrigin: env.WEB_ORIGIN });

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API berjalan di http://localhost:${info.port}`);
});
