import { test, expect } from "../../src/fixtures";
import { env } from "../../src/config";
import { testUsers, chatData } from "../../src/data";

/**
 * Canvas interaction test suite.
 * Tests zoom gestures and drawing within the chat canvas.
 *
 * Tags: @canvas @regression
 */
test.describe("Canvas – Zoom & Draw", () => {
  test.beforeEach(async ({ profilePage, chatPage }) => {
    test.skip(!env.TEST_RECIPIENT, "TEST_RECIPIENT required in .env");
    await profilePage.goToUser(testUsers.recipient.username);
    await profilePage.openChat();
    await chatPage.unlockIfNeeded(chatData.pin);
  });

  test("zoom in and out on chat canvas @canvas @regression", async ({ chatPage }) => {
    await chatPage.zoomCanvas();
    await chatPage.expectNoError();
  });

  test("draw a stroke on canvas @canvas @regression", async ({ chatPage }) => {
    await chatPage.drawStroke();
    await chatPage.expectNoError();
  });
});
