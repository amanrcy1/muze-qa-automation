import { test, expect } from "../../src/fixtures";
import { env } from "../../src/config";
import { testUsers, chatData, generateTestMessage } from "../../src/data";

/**
 * Messaging test suite.
 * Tests navigating to a profile, unlocking chat, and sending messages.
 *
 * Tags: @messaging @regression
 */
test.describe("Messaging – Send & Receive", () => {
  test.beforeEach(async ({ profilePage }) => {
    test.skip(!env.TEST_RECIPIENT, "TEST_RECIPIENT required in .env");
    await profilePage.goToUser(testUsers.recipient.username);
  });

  test("navigate to recipient profile and open chat @messaging @smoke", async ({ profilePage }) => {
    await profilePage.openChat();
  });

  test("unlock encrypted chat with PIN @messaging @regression", async ({ profilePage, chatPage }) => {
    await profilePage.openChat();
    await chatPage.unlockIfNeeded(chatData.pin);
  });

  test("send a text message and verify it appears @messaging @regression", async ({
    profilePage,
    chatPage,
  }) => {
    await profilePage.openChat();
    await chatPage.unlockIfNeeded(chatData.pin);

    const message = await chatPage.sendMessage();
    await chatPage.expectMessageVisible(message);
  });
});
