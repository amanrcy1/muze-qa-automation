import { test, expect } from "../../src/fixtures";
import { env } from "../../src/config";

/**
 * Authentication test suite.
 * Tests the sign-in modal, validation, and login flow.
 *
 * Tags: @auth @smoke
 */
test.describe("Auth – Sign In", () => {
  test("sign-in modal shows email input and Google option @auth @smoke", async ({ authPage }) => {
    await authPage.openSignInModal();
    await authPage.expectModalVisible();
  });

  test("invalid email is rejected — OTP fields do not appear @auth @regression", async ({ authPage }) => {
    await authPage.openSignInModal();
    await authPage.submitEmail("not-an-email");
    await authPage.expectOtpFieldsHidden();
  });

  test("valid email triggers OTP fields @auth @regression", async ({ authPage }) => {
    test.skip(!env.MUZE_EMAIL || !env.GMAIL_APP_PASSWORD, "Credentials required");
    test.setTimeout(90_000);

    await authPage.openSignInModal();
    await authPage.submitEmail(env.MUZE_EMAIL);
    await authPage.expectOtpFieldsVisible();
  });
});
