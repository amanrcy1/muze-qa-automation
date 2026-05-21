/**
 * Test data constants and generators.
 * Keep test data separate from test logic for easy maintenance.
 */

import { env } from "../config";

export const testUsers = {
  primary: {
    email: env.MUZE_EMAIL,
    appPassword: env.GMAIL_APP_PASSWORD,
  },
  recipient: {
    username: env.TEST_RECIPIENT,
  },
} as const;

export const chatData = {
  pin: env.CHAT_PIN,
} as const;

/** Generate a unique, timestamped test message */
export function generateTestMessage(prefix = "Automated test"): string {
  return `${prefix} – ${new Date().toISOString()}`;
}
