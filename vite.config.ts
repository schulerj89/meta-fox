import { defineConfig } from 'vite';
export default defineConfig({
  server: { port: 5173, host: true },
  build: { target: 'es2021', outDir: 'dist' },
  test: { environment: 'jsdom', globals: true, include: ['tests/**/*.test.ts'] } as any,
});
