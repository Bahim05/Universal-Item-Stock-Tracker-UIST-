import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createDb } from './db/client';
import { parseEnv } from './env';
import { createJwksFetcher } from './middleware/auth';

const env = parseEnv(process.env);
const { db } = createDb(env.DATABASE_URL);

const app = createApp({
  webOrigin: env.WEB_ORIGIN,
  db,
  auth: {
    issuer: `${env.SUPABASE_URL}/auth/v1`,
    getKeys: createJwksFetcher(`${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`),
  },
});

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API berjalan di http://localhost:${info.port}`);
});
