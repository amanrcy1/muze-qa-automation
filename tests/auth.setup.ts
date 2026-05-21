import { test as setup } from "@playwright/test";
import { AuthPage } from "../src/pages";
import { fetchMuzeOtp } from "../src/helpers";
import { env, requireEnv } from "../src/config";

/**
 * Authentication setup — runs once before all test projects.
 * Saves authenticated browser state to tests/.auth/user.json
 * so subsequent specs don't need to re-login.
 */
const authFile = "tests/.auth/user.json";

setup("authenticate", async ({ page }) => {
  requireEnv("MUZE_EMAIL", "GMAIL_APP_PASSWORD");

  const authPage = new AuthPage(page);

  // Open sign-in and submit email
  await authPage.openSignInModal();
  await authPage.submitEmail(env.MUZE_EMAIL);
  await authPage.expectOtpFieldsVisible();

  // Fetch OTP from Gmail
  const otp = await fetchMuzeOtp(env.MUZE_EMAIL, env.GMAIL_APP_PASSWORD);

  // Enter OTP and verify login
  await authPage.enterOtp(otp);
  await authPage.expectLoggedIn();

  // Save authenticated state
  await page.context().storageState({ path: authFile });
});
