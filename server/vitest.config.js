import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // All test files share one database, so they must not run at the same time.
    fileParallelism: false,
  },
});
