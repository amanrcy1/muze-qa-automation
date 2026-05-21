import { Page, expect } from "@playwright/test";

/**
 * Base page object — shared navigation and utility methods.
 * All page objects extend this class.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** Navigate to a relative path on the app */
  async navigate(path = "/") {
    await this.page.goto(path, { waitUntil: "domcontentloaded" });
  }

  /** Wait for a short pause — use sparingly, prefer explicit waits */
  async pause(ms = 1000) {
    await this.page.waitForTimeout(ms);
  }

  /** Assert current URL contains a substring */
  async expectUrlContains(substring: string) {
    await expect(this.page).toHaveURL(new RegExp(substring));
  }

  /** Assert page did not navigate to an error page */
  async expectNoError() {
    await expect(this.page).not.toHaveURL(/error/i);
  }
}
