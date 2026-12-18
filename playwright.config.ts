import "dotenv/config";
import { defineConfig } from "@playwright/test";

const database = process.env.E2E_DATABASE_URL;
const url = new URL(database ?? "");
if (url.protocol !== "mysql:" || url.hostname !== "127.0.0.1" || url.port !== "3306" || url.pathname !== "/healthtrack_e2e_db" || url.username !== "healthtrack_e2e") {
  throw new Error("Playwright requires the dedicated XAMPP E2E database and runtime account");
}
const baseURL = "http://localhost:3011";

export default defineConfig({
  testDir: "./tests/e2e",
  expect: { timeout: 12_000 },
  use: {
    baseURL,
    actionTimeout: 12_000,
    navigationTimeout: 15_000,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: "off",
  },
  webServer: {
    command: "npm start -- -H 127.0.0.1 -p 3011",
    url: `${baseURL}/login`,
    reuseExistingServer: false,
    env: { DATABASE_URL: url.href, NEXTAUTH_URL: baseURL },
  },
});
