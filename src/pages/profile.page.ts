import { expect } from "@playwright/test";
import { BasePage } from "./base.page";
import { selectors } from "../config";

/**
 * Page object for user profile pages.
 * Handles follow/unfollow and initiating a message.
 */
export class ProfilePage extends BasePage {
  private get messageButton() {
    return this.page.locator(selectors.messaging.messageButton).first();
  }

  private get followButton() {
    return this.page.locator(selectors.messaging.followButton).first();
  }

  /** Navigate to a user's profile */
  async goToUser(username: string) {
    const handle = username.startsWith("@") ? username.slice(1) : username;
    await this.navigate(`/@${handle}`);
    await this.pause(2_000);
  }

  /** Follow the user if not already followed */
  async followIfNeeded() {
    const messageVisible = await this.messageButton.isVisible().catch(() => false);
    if (!messageVisible) {
      await this.followButton.click();
      await this.pause(2_000);
    }
  }

  /** Click the Message button to open chat */
  async openChat() {
    await this.followIfNeeded();
    await this.messageButton.waitFor({ state: "visible", timeout: 10_000 });
    await this.messageButton.click();
    await this.pause(3_000);
  }
}
