import { defineConfig } from "@playwright/test";
import { cpSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");
const isolated = resolve(root, ".next/sync-app");
if (!process.env.TEST_WORKER_INDEX) {
  mkdirSync(isolated, { recursive:true });
  for (const file of ["src","public","package.json","tsconfig.json","next.config.ts","postcss.config.mjs"]) {
    cpSync(resolve(root,file),resolve(isolated,file),{recursive:true});
  }
}

// Separate build settings: never point the sync fixture at a real service.
export default defineConfig({
  testMatch: ["conversationSync.spec.ts", "feedback.spec.ts"],
  timeout: 90000,
  use: {
    actionTimeout: 10000,
    baseURL: "http://127.0.0.1:3151",
    launchOptions: { channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  },
  webServer: {
    // Cold Next.js compilation happens before the first browser test starts.
    timeout: 180_000,
    command: "node ../../node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 3151",
    url: "http://127.0.0.1:3151",
    cwd: isolated,
    env: {
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54399",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-test-only",
    },
  },
});
