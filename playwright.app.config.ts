import { defineConfig } from "@playwright/test";
import { APP_ORIGIN, APP_PORT, FAKE_API_ORIGIN } from "./tests/app/support/env";

// Seam 2 (app) — the real frontend in Chromium with the backend faked at the network.
// Kept in its own config so `npm run test:golden` (playwright.config.ts) never starts a
// dev server. Run with `npm run test:app`; see tests/app/README.md.
export default defineConfig({
  testDir: "tests/app",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  reporter: [["line"]],
  projects: [
    {
      name: "app",
      use: {
        browserName: "chromium",
        headless: true,
        baseURL: APP_ORIGIN,
        viewport: { width: 1440, height: 900 },
        // Service workers would bypass page routing and let requests escape the fake.
        serviceWorkers: "block",
      },
    },
  ],
  webServer: {
    command: `npx vue-cli-service serve --port ${APP_PORT}`,
    url: APP_ORIGIN,
    // Never reuse: a server started by hand would have the real .env and talk to the
    // real API. A busy port fails fast instead.
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
    // Real env vars win over .env, so the app talks to a host that can't resolve and
    // that the fake answers, and nothing reports to Sentry or analytics.
    env: {
      VUE_APP_ENVIRONMENT: "test",
      VUE_APP_BASE_API_URL: FAKE_API_ORIGIN,
      VUE_APP_BASE_URL: APP_ORIGIN,
      VUE_APP_SENTRY_DSN: "",
      VUE_APP_GOOGLE_ANALYTICS_MEASUREMENT_ID: "",
      VUE_APP_CLARITY_ID: "",
    },
  },
});
