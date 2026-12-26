import { defineConfig, devices } from "@playwright/test";

const port = 4173;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", actionTimeout: 5_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // Accounts are on, but every request to Neon is answered by tests/e2e/fakeNeon.ts.
    // It has its own port and folder, so it can run next to another preview.
    command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${port} --strictPort --bypass-lock`,
    env: { VITE_NEON_DATABASE_URL: "https://ep-test.us-east-2.aws.neon.tech/neondb" },
    port,
    reuseExistingServer: false,
  },
});
