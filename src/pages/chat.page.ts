import { expect } from "@playwright/test";
import { BasePage } from "./base.page";
import { selectors } from "../config";

/**
 * Page object for the chat/messaging interface.
 * Handles encryption unlock, sending messages, and canvas interactions.
 */
export class ChatPage extends BasePage {
  private get unlockButton() {
    return this.page.locator(selectors.chat.unlockButton);
  }

  private get messageInput() {
    return this.page.locator(selectors.messaging.messageInput).first();
  }

  private get sendButton() {
    return this.page.locator(selectors.messaging.sendButton).first();
  }

  private get chatArea() {
    return this.page.locator(selectors.chat.chatArea).first();
  }

  private get drawTool() {
    return this.page.locator(selectors.canvas.drawTool).first();
  }

  /** Enter the encryption PIN if the unlock modal is showing */
  async unlockIfNeeded(pin: string) {
    const isVisible = await this.unlockButton.isVisible({ timeout: 5_000 }).catch(() => false);
    if (!isVisible) return;

    // PIN input boxes lack standard selectors — use position-based click
    const unlockBox = await this.unlockButton.boundingBox();
    if (unlockBox) {
      const firstBoxX = unlockBox.x + unlockBox.width / 2 - 100;
      const firstBoxY = unlockBox.y - 50;
      await this.page.mouse.click(firstBoxX, firstBoxY);
      await this.pause(300);
    }

    await this.page.keyboard.type(pin, { delay: 150 });
    await this.pause(500);
    await this.unlockButton.click({ force: true });
    await this.pause(3_000);
  }

  /** Send a text message and return the message content */
  async sendMessage(text?: string): Promise<string> {
    await this.messageInput.waitFor({ state: "visible", timeout: 15_000 });
    await this.messageInput.click();

    const message = text ?? `Automated test – ${new Date().toISOString()}`;
    await this.messageInput.fill(message);

    const sendVisible = await this.sendButton.isVisible().catch(() => false);
    if (sendVisible) {
      await this.sendButton.click();
    } else {
      await this.messageInput.press("Enter");
    }

    return message;
  }

  /** Assert a message text is visible in the chat */
  async expectMessageVisible(text: string) {
    await expect(this.page.locator(`text="${text}"`)).toBeVisible({ timeout: 15_000 });
  }

  /** Perform zoom interaction on the chat canvas area */
  async zoomCanvas() {
    const chatVisible = await this.chatArea.isVisible({ timeout: 5_000 }).catch(() => false);
    if (!chatVisible) return;

    const box = await this.chatArea.boundingBox();
    if (!box) return;

    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await this.page.keyboard.down("Control");
    await this.page.mouse.wheel(0, -100);
    await this.pause(500);
    await this.page.mouse.wheel(0, 100);
    await this.page.keyboard.up("Control");
    await this.pause(500);
  }

  /** Perform a draw stroke if the draw tool is available */
  async drawStroke() {
    const drawVisible = await this.drawTool.isVisible({ timeout: 3_000 }).catch(() => false);
    if (!drawVisible) return;

    await this.drawTool.click();
    await this.pause(500);

    const box = await this.chatArea.boundingBox();
    if (!box) return;

    const startX = box.x + box.width * 0.3;
    const startY = box.y + box.height * 0.4;
    const endX = box.x + box.width * 0.7;
    const endY = box.y + box.height * 0.6;

    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    for (let i = 1; i <= 5; i++) {
      await this.page.mouse.move(
        startX + ((endX - startX) * i) / 5,
        startY + ((endY - startY) * i) / 5
      );
      await this.pause(50);
    }
    await this.page.mouse.up();
  }
}
