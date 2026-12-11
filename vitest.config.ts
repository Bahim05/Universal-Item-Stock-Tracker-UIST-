import { defineConfig } from 'vitest/config';

// Satu perintah `pnpm test` di root menjalankan test di semua paket.
export default defineConfig({
  test: {
    projects: ['apps/*', 'packages/*'],
  },
});
