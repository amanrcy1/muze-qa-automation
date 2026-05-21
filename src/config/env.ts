import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

/**
 * Centralized environment config with validation.
 * All env variables accessed through this module — single source of truth.
 */
export const env = {
  // Auth
  MUZE_EMAIL: process.env.MUZE_EMAIL ?? "",
  GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD ?? "",

  // Test data
  TEST_RECIPIENT: process.env.TEST_RECIPIENT ?? "",
  CHAT_PIN: process.env.CHAT_PIN ?? "111000",

  // App
  BASE_URL: process.env.BASE_URL ?? "https://muze.so",

  // Runtime
  CI: !!process.env.CI,
} as const;

/** Validates that required env vars are present for a given test suite */
export function requireEnv(...keys: (keyof typeof env)[]): void {
  const missing = keys.filter((k) => !env[k]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. Check your .env file.`
    );
  }
}
