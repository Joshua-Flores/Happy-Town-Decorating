import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:4317',
    viewport: { width: 1280, height: 720 },
    channel: 'chromium',
    launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] },
  },
  webServer: { command: 'npx vite build --logLevel error && npx vite preview --port 4317 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:4317', timeout: 60_000 },
});
