import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Gagal jelas kalau port sudah dipakai, supaya alamat web selalu sama
    // dengan WEB_ORIGIN di apps/api/.env.
    strictPort: true,
  },
});
