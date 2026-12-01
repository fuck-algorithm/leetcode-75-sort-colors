import { defineConfig, devices } from '@playwright/test';

// 端口必须落在 30000-65535 的高位段，且不能撞上本机其它 agent 会话的 vite 实例。
// reuseExistingServer 设为 false：复用别人的服务会让测试静默跑错项目。
const PLAYWRIGHT_PORT = Number(process.env.PLAYWRIGHT_PORT ?? '41753');
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PLAYWRIGHT_PORT}/`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1920, height: 1080 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  webServer: {
    command: `VITE_APP_BASE=/ npm run dev -- --port ${PLAYWRIGHT_PORT} --strictPort --host 127.0.0.1`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 180_000
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
});


