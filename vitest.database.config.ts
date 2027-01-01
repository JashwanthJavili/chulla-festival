import { defineConfig } from 'vitest/config';

/** Tests that need the local Firebase emulators. See `npm run test:database`. */
export default defineConfig({
  resolve: { alias: { '@': '/src' } },
  test: { environment: 'node', include: ['tests/emulator/*.test.ts'], testTimeout: 60_000, hookTimeout: 30_000, fileParallelism: false },
});
