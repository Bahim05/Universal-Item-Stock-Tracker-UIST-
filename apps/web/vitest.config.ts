import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'web',
    // Belum ada test di web. Opsi ini mencegah `pnpm test` gagal karenanya.
    passWithNoTests: true,
  },
});
