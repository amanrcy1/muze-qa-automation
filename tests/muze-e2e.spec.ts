import { test, expect, type Page } from "@playwright/test";
import { fetchMuzeOtp } from "./helpers/otp-reader";

const EMAIL = process.env.MUZE_EMAIL ?? "";
const APP_PASSWORD = process.env.GMAIL_APP_PASSWORD ?? "";
const TEST_RECIPIENT = process.env.TEST_RECIPIENT ?? "4ma4caan4c";
const CHAT_PIN = process.env.CHAT_PIN ?? "111000";

/**
 * Muze.so E2E — Login → Message → Canvas
 * Single browser, serial execution. OTP fetched via Gmail IMAP.
 */
test.describe.serial("Muze.so – Full E2E Flow", () => {
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
  });

  test.afterAll(async () => {
    await page.close();
  });

  // Verify the sign-in modal renders correctly with both auth options
  test("1. Sign-in modal shows email input and Google option", async () => {
    await page.goto("https://muze.so", { waitUntil: "domcontentloaded" });

    // Open the auth modal
    await page.getByRole("button", { name: /sign in/i }).first().click();

    // Verify email input is present
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[name="email"]');
    await expect(emailInput.first()).toBeVisible({ timeout: 10_000 });

    // Verify Google OAuth option is available
    const googleBtn = page.locator('button:has-text("Google"), [aria-label*="Google" i]');
    await expect(googleBtn.first()).toBeVisible();
  });

  // Validate that invalid email does not proceed to OTP step
  test("2. Invalid email is rejected — OTP fields do not appear", async () => {
    // Enter an invalid email format
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[name="email"]');
    await emailInput.first().fill("not-an-email");

    // Attempt to submit
    const continueBtn = page.locator('button[type="submit"], button:has-text("Continue")');
    await continueBtn.first().click();
    await page.waitForTimeout(2_000);

    // OTP digit fields should not appear for invalid email
    const otpFields = page.locator('input[maxlength="1"]');
    const otpCount = await otpFields.count();
    expect(otpCount).toBe(0);
  });

  // Full login flow: submit email → fetch OTP from Gmail → enter code → verify login
  test("3. Full login: email → OTP fetched from Gmail → logged in", async () => {
    test.skip(!EMAIL || !APP_PASSWORD, "MUZE_EMAIL and GMAIL_APP_PASSWORD required in .env");
    test.setTimeout(90_000);

    // Start fresh — navigate and open sign-in
    await page.goto("https://muze.so", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /sign in/i }).first().click();

    // Enter valid email and submit
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[name="email"]');
    await emailInput.first().waitFor({ state: "visible", timeout: 10_000 });
    await emailInput.first().fill(EMAIL);

    const continueBtn = page.locator('button[type="submit"], button:has-text("Continue")');
    await continueBtn.first().click();
    await page.waitForTimeout(3_000);

    // Verify OTP input fields appeared
    const otpFields = page.locator('input[maxlength="1"]');
    await expect(otpFields.first()).toBeVisible({ timeout: 10_000 });

    // Fetch the OTP code from Gmail inbox via IMAP
    const otp = await fetchMuzeOtp(EMAIL, APP_PASSWORD);

    // Type OTP into the digit fields
    await otpFields.first().click({ force: true });
    await page.keyboard.type(otp, { delay: 100 });
    await page.waitForTimeout(1_000);

    // Submit OTP if verify/continue button is visible
    const verifyBtn = page.locator('button[type="submit"], button:has-text("Continue"), button:has-text("Verify")');
    if (await verifyBtn.first().isVisible().catch(() => false)) {
      await verifyBtn.first().click();
    }

    // Assert login succeeded — SIGN IN button should no longer be visible
    await expect(page.getByRole("button", { name: /sign in/i }).first()).toBeHidden({ timeout: 20_000 });
  });

  // Navigate to recipient's profile and initiate a chat conversation
  test("4. Navigate to recipient profile and click Message", async () => {
    await page.goto(`https://muze.so/@${TEST_RECIPIENT}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2_000);

    // Check if Message button is visible (user already followed)
    const messageBtn = page.locator('button:has-text("Message")').first();
    const messageVisible = await messageBtn.isVisible().catch(() => false);

    // If not visible, follow the user first — Message appears after following
    if (!messageVisible) {
      const followBtn = page.locator('button:has-text("Follow")').first();
      await followBtn.click();
      await page.waitForTimeout(2_000);
    }

    // Click Message to open chat
    await messageBtn.waitFor({ state: "visible", timeout: 10_000 });
    await messageBtn.click();
    await page.waitForTimeout(3_000);
  });

  // Handle the encryption PIN modal that appears on first chat access per device
  test("5. Enter encryption PIN to unlock secure chats", async () => {
    const unlockBtn = page.getByRole("button", { name: /unlock/i });
    const modalVisible = await unlockBtn.isVisible({ timeout: 5_000 }).catch(() => false);

    // Skip if already unlocked from a previous session
    if (!modalVisible) return;

    // PIN input boxes lack standard selectors (no name, id, or data-testid)
    // Using Unlock button position as anchor to locate the first PIN box
    const unlockBox = await unlockBtn.boundingBox();
    if (unlockBox) {
      const firstBoxX = unlockBox.x + unlockBox.width / 2 - 100;
      const firstBoxY = unlockBox.y - 50;
      await page.mouse.click(firstBoxX, firstBoxY);
      await page.waitForTimeout(300);
    }

    // Type PIN digits — auto-advances between fields
    await page.keyboard.type(CHAT_PIN, { delay: 150 });
    await page.waitForTimeout(500);

    // Submit
    await unlockBtn.click({ force: true });
    await page.waitForTimeout(3_000);
  });

  // Send a timestamped message and verify it renders in the conversation
  test("6. Send a text message and verify it appears", async () => {
    // Locate the message input (could be textarea, contenteditable, or input)
    const msgInput = page.locator(
      'textarea, [contenteditable="true"], ' +
        'input[placeholder*="message" i], input[placeholder*="type" i], ' +
        'input[placeholder*="write" i], [role="textbox"]'
    ).first();

    await msgInput.waitFor({ state: "visible", timeout: 15_000 });
    await msgInput.click();

    // Use timestamp to make each test message unique and verifiable
    const testMessage = `Automated test – ${new Date().toISOString()}`;
    await msgInput.fill(testMessage);

    // Send via button if available, otherwise fallback to Enter key
    const sendBtn = page.locator('button[aria-label*="send" i], button:has-text("Send")').first();
    if (await sendBtn.isVisible().catch(() => false)) {
      await sendBtn.click();
    } else {
      await msgInput.press("Enter");
    }

    // Assert the sent message is visible in the chat
    await expect(page.locator(`text="${testMessage}"`)).toBeVisible({ timeout: 15_000 });
  });

  // Bonus: Test canvas-like interactions (zoom, draw) in the chat area
  test("7. [BONUS] Canvas interaction — zoom and draw in chat", async () => {
    // Muze chat supports canvas interactions (zoom, draw, layer)
    // Web beta has limited support — testing what's available

    const chatArea = page.locator(
      '[class*="chat"], [class*="message-list"], [class*="conversation"], ' +
        '[class*="canvas"], main, [role="main"]'
    ).first();

    const chatVisible = await chatArea.isVisible({ timeout: 5_000 }).catch(() => false);

    if (chatVisible) {
      const box = await chatArea.boundingBox();
      if (box) {
        // Test zoom: Ctrl+Scroll is the standard canvas zoom gesture
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.keyboard.down("Control");
        await page.mouse.wheel(0, -100); // zoom in
        await page.waitForTimeout(500);
        await page.mouse.wheel(0, 100); // zoom out
        await page.keyboard.up("Control");
        await page.waitForTimeout(500);
      }
    }

    // Look for draw/pen tool in chat toolbar
    const drawTool = page.locator(
      'button[aria-label*="draw" i], button[aria-label*="pen" i], ' +
        '[class*="pen"], [class*="draw"], [data-testid*="draw"]'
    );

    const drawVisible = await drawTool.first().isVisible({ timeout: 3_000 }).catch(() => false);

    if (drawVisible) {
      // Activate draw tool and perform a stroke across the canvas
      await drawTool.first().click();
      await page.waitForTimeout(500);

      const canvasBox = await chatArea.boundingBox();
      if (canvasBox) {
        const startX = canvasBox.x + canvasBox.width * 0.3;
        const startY = canvasBox.y + canvasBox.height * 0.4;
        const endX = canvasBox.x + canvasBox.width * 0.7;
        const endY = canvasBox.y + canvasBox.height * 0.6;

        await page.mouse.move(startX, startY);
        await page.mouse.down();
        for (let i = 1; i <= 5; i++) {
          await page.mouse.move(
            startX + ((endX - startX) * i) / 5,
            startY + ((endY - startY) * i) / 5
          );
          await page.waitForTimeout(50);
        }
        await page.mouse.up();
      }
    }

    // Assert page stability — no crash during canvas interactions
    await expect(page).not.toHaveURL(/error/i);
  });
});
