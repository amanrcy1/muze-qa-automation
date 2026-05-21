import { expect } from "@playwright/test";
import { BasePage } from "./base.page";
import { selectors } from "../config";

/**
 * Page object for the authentication flow.
 * Encapsulates sign-in modal, email entry, and OTP verification.
 */
export class AuthPage extends BasePage {
  private get signInButton() {
    return this.page.locator(selectors.auth.signInButton).first();
  }

  private get emailInput() {
    return this.page.locator(selectors.auth.emailInput).first();
  }

  private get continueButton() {
    return this.page.locator(selectors.auth.continueButton).first();
  }

  private get otpFields() {
    return this.page.locator(selectors.auth.otpFields);
  }

  private get verifyButton() {
    return this.page.locator(selectors.auth.verifyButton).first();
  }

  private get googleButton() {
    return this.page.locator(selectors.auth.googleButton).first();
  }

  /** Open the sign-in modal */
  async openSignInModal() {
    await this.navigate("/");
    await this.signInButton.click();
  }

  /** Assert the sign-in modal is visible with email + Google options */
  async expectModalVisible() {
    await expect(this.emailInput).toBeVisible({ timeout: 10_000 });
    await expect(this.googleButton).toBeVisible();
  }

  /** Enter email and submit the form */
  async submitEmail(email: string) {
    await this.emailInput.waitFor({ state: "visible", timeout: 10_000 });
    await this.emailInput.fill(email);
    await this.continueButton.click();
    await this.pause(3_000);
  }

  /** Assert OTP input fields are visible */
  async expectOtpFieldsVisible() {
    await expect(this.otpFields.first()).toBeVisible({ timeout: 10_000 });
  }

  /** Assert OTP input fields are NOT visible */
  async expectOtpFieldsHidden() {
    const count = await this.otpFields.count();
    expect(count).toBe(0);
  }

  /** Enter OTP code into the digit fields */
  async enterOtp(code: string) {
    await this.otpFields.first().click({ force: true });
    await this.page.keyboard.type(code, { delay: 100 });
    await this.pause(1_000);

    // Submit if verify button is visible
    const isVisible = await this.verifyButton.isVisible().catch(() => false);
    if (isVisible) {
      await this.verifyButton.click();
    }
  }

  /** Assert login succeeded (sign-in button is gone) */
  async expectLoggedIn() {
    await expect(this.signInButton).toBeHidden({ timeout: 20_000 });
  }

  /** Full login flow: open modal → submit email → enter OTP */
  async login(email: string, otp: string) {
    await this.openSignInModal();
    await this.submitEmail(email);
    await this.expectOtpFieldsVisible();
    await this.enterOtp(otp);
    await this.expectLoggedIn();
  }
}
