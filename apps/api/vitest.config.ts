import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'api',
    environment: 'node',
    // Test inventory memanggil database Supabase dan Admin API lewat
    // internet, jadi batas waktunya lebih longgar dari bawaan.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // File test dijalankan satu per satu. Setiap file membuka pool 5
    // koneksi, sedangkan session pooler Supabase hanya menerima 15 klien,
    // jadi lima file database yang berjalan bersamaan melewati batas itu.
    fileParallelism: false,
  },
});
