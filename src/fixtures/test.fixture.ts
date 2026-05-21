import { test as base } from "@playwright/test";
import { AuthPage } from "../pages/auth.page";
import { ProfilePage } from "../pages/profile.page";
import { ChatPage } from "../pages/chat.page";

/**
 * Custom Playwright fixtures that inject page objects into every test.
 *
 * Usage in spec files:
 *   import { test, expect } from "../../src/fixtures/test.fixture";
 *
 *   test("login works", async ({ authPage }) => {
 *     await authPage.openSignInModal();
 *   });
 */

type MuzeFixtures = {
  authPage: AuthPage;
  profilePage: ProfilePage;
  chatPage: ChatPage;
};

export const test = base.extend<MuzeFixtures>({
  authPage: async ({ page }, use) => {
    await use(new AuthPage(page));
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
  chatPage: async ({ page }, use) => {
    await use(new ChatPage(page));
  },
});

export { expect } from "@playwright/test";
