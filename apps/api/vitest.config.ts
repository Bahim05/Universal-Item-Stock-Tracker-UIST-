import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'api',
    environment: 'node',
    // Test inventory memanggil database Supabase dan Admin API lewat
    // internet, jadi batas waktunya lebih longgar dari bawaan.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
