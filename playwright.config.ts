import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4218";

export default defineConfig({
  testDir: "./tests",
  forbidOnly: true,
  reporter: "list",
  use: {
    baseURL,
    channel: "chrome",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  },
  webServer: {
    command: "npm run preview -- --ignore-lock --port 4218",
    url: baseURL,
    reuseExistingServer: false,
  },
});
