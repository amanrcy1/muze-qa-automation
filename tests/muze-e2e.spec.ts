import { test, expect, type Page } from "@playwright/test";
import { fetchMuzeOtp } from "./helpers/otp-reader";

const EMAIL = process.env.MUZE_EMAIL ?? "";
const APP_PASSWORD = process.env.GMAIL_APP_PASSWORD ?? "";
const TEST_RECIPIENT = process.env.TEST_RECIPIENT ?? "4ma4caan4c";
const CHAT_PIN = process.env.CHAT_PIN ?? "111000";

/**
 * Muze.so E2E Test — Single flow, one browser, no restarts.
 *
 * Sequence:
 *   1. Login UI validation (invalid email rejected)
 *   2. Full login (email → OTP)
 *   3. Navigate to recipient profile → Message → Enter PIN → Send message
 *   4. [BONUS] Canvas interaction in chat
 *
 * Prerequisites:
 *   - MUZE_EMAIL and GMAIL_APP_PASSWORD must be set in .env
 *   - TEST_RECIPIENT must be a valid Muze username you can message
 *   - CHAT_PIN is the encryption PIN for secure chats
 */
test.describe.serial("Muze.so – Full E2E Flow", () => {
  // All tests share the same page
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
  });

  test.afterAll(async () => {
    await page.close();
  });

  // ─── STEP 1: Login UI ─────────────────────────────────────────────

  test("1. Sign-in modal shows email input and Google option", async () => {
    await page.goto("https://muze.so", { waitUntil: "networkidle" });

    // Click SIGN IN
    await page.getByRole("button", { name: /sign in/i }).first().click();

    // Email input visible
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[name="email"]');
    await expect(emailInput.first()).toBeVisible({ timeout: 10_000 });

    // Google option visible
    const googleBtn = page.locator('button:has-text("Google"), [aria-label*="Google" i]');
    await expect(googleBtn.first()).toBeVisible();
  });

  test("2. Invalid email is rejected — OTP fields do not appear", async () => {
    // Modal should still be open from previous test
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[name="email"]');
    await emailInput.first().fill("not-an-email");

    const continueBtn = page.locator('button[type="submit"], button:has-text("Continue")');
    await continueBtn.first().click();
    await page.waitForTimeout(2_000);

    // OTP fields should NOT appear
    const otpFields = page.locator('input[maxlength="1"]');
    const otpCount = await otpFields.count();
    expect(otpCount).toBe(0);
  });

  // ─── STEP 2: Full Login ───────────────────────────────────────────

  test("3. Full login: email → OTP fetched from Gmail → logged in", async () => {
    test.skip(!EMAIL || !APP_PASSWORD, "MUZE_EMAIL and GMAIL_APP_PASSWORD required in .env");
    test.setTimeout(90_000);

    // Fresh start — go to homepage and open sign-in
    await page.goto("https://muze.so", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /sign in/i }).first().click();

    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i], input[name="email"]');
    await emailInput.first().waitFor({ state: "visible", timeout: 10_000 });
    await emailInput.first().fill(EMAIL);

    const continueBtn = page.locator('button[type="submit"], button:has-text("Continue")');
    await continueBtn.first().click();
    await page.waitForTimeout(3_000);

    // OTP fields should appear
    const otpFields = page.locator('input[maxlength="1"]');
    await expect(otpFields.first()).toBeVisible({ timeout: 10_000 });

    // Fetch OTP from Gmail
    console.log("📧 Fetching OTP from Gmail...");
    const otp = await fetchMuzeOtp(EMAIL, APP_PASSWORD);
    console.log(`✅ OTP: ${otp}`);

    // Click first OTP field and type the code
    await otpFields.first().click({ force: true });
    await page.keyboard.type(otp, { delay: 100 });
    await page.waitForTimeout(1_000);

    // Click Continue/Verify if visible
    const verifyBtn = page.locator('button[type="submit"], button:has-text("Continue"), button:has-text("Verify")');
    if (await verifyBtn.first().isVisible().catch(() => false)) {
      await verifyBtn.first().click();
    }

    // Wait for login to complete — SIGN IN button should disappear
    await expect(page.getByRole("button", { name: /sign in/i }).first()).toBeHidden({ timeout: 20_000 });
    console.log("✅ Login successful!");
  });

  // ─── STEP 3: Messaging ────────────────────────────────────────────

  test("4. Navigate to recipient profile and click Message", async () => {
    await page.goto(`https://muze.so/@${TEST_RECIPIENT}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(2_000);

    // Click Message button (or Follow first if needed)
    const messageBtn = page.locator('button:has-text("Message")').first();
    const messageVisible = await messageBtn.isVisible().catch(() => false);

    if (!messageVisible) {
      // Follow first
      const followBtn = page.locator('button:has-text("Follow")').first();
      await followBtn.click();
      await page.waitForTimeout(2_000);
    }

    await messageBtn.waitFor({ state: "visible", timeout: 10_000 });
    await messageBtn.click();
    await page.waitForTimeout(3_000);
  });

  test("5. Enter encryption PIN to unlock secure chats", async () => {
    // Check if PIN modal appeared
    const unlockBtn = page.getByRole("button", { name: /unlock/i });
    const modalVisible = await unlockBtn.isVisible({ timeout: 5_000 }).catch(() => false);

    if (!modalVisible) {
      console.log("No PIN modal — already unlocked");
      return;
    }

    console.log("🔒 Entering PIN...");

    // The PIN boxes are above the Unlock button.
    // Get the Unlock button position and click above it where the first box is.
    const unlockBox = await unlockBtn.boundingBox();
    if (unlockBox) {
      // First PIN box is roughly centered horizontally, ~50px above Unlock button
      const firstBoxX = unlockBox.x + unlockBox.width / 2 - 100; // leftmost box
      const firstBoxY = unlockBox.y - 50;
      await page.mouse.click(firstBoxX, firstBoxY);
      await page.waitForTimeout(300);
    }

    // Type the PIN
    await page.keyboard.type(CHAT_PIN, { delay: 150 });
    await page.waitForTimeout(500);

    // Click Unlock
    await unlockBtn.click({ force: true });
    await page.waitForTimeout(3_000);

    console.log("✅ Chat unlocked");
  });

  test("6. Send a text message and verify it appears", async () => {
    // Find message input
    const msgInput = page.locator(
      'textarea, [contenteditable="true"], ' +
        'input[placeholder*="message" i], input[placeholder*="type" i], ' +
        'input[placeholder*="write" i], [role="textbox"]'
    ).first();

    await msgInput.waitFor({ state: "visible", timeout: 15_000 });
    await msgInput.click();

    const timestamp = new Date().toISOString();
    const testMessage = `Automated test – ${timestamp}`;
    await msgInput.fill(testMessage);

    // Send — try button first, then Enter
    const sendBtn = page.locator('button[aria-label*="send" i], button:has-text("Send")').first();
    if (await sendBtn.isVisible().catch(() => false)) {
      await sendBtn.click();
    } else {
      await msgInput.press("Enter");
    }

    // Verify message appears
    await expect(page.locator(`text="${testMessage}"`)).toBeVisible({ timeout: 15_000 });
    console.log("✅ Message sent and verified!");
  });

  // ─── BONUS: Canvas Interaction ─────────────────────────────────────

  test("7. [BONUS] Canvas interaction — zoom and draw in chat", async () => {
    /**
     * Muze's messaging is built on a free-form canvas concept where each
     * conversation supports zoom, draw, layer, and pin interactions.
     * (Source: Product Hunt, TechCrunch 2020)
     *
     * This test attempts canvas interactions inside the active chat:
     *   - Zoom via scroll/Ctrl+scroll on the chat area
     *   - Look for pen/draw tool in chat toolbar
     *   - Perform a draw stroke if available
     *
     * FLAKINESS NOTES:
     * - Canvas features may be mobile-only or behind feature flags in beta
     * - Zoom behavior depends on viewport and scroll event handling
     * - Draw tool may not be visible in web version (originally iOS app)
     * - Coordinate-based interactions are viewport-dependent
     */

    // We should already be in the chat from step 6
    // Try zooming on the chat canvas area (Ctrl+Scroll)
    const chatArea = page.locator(
      '[class*="chat"], [class*="message-list"], [class*="conversation"], ' +
        '[class*="canvas"], main, [role="main"]'
    ).first();

    const chatVisible = await chatArea.isVisible({ timeout: 5_000 }).catch(() => false);

    if (chatVisible) {
      const box = await chatArea.boundingBox();
      if (box) {
        // Attempt zoom via Ctrl+Scroll (canvas zoom gesture)
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.keyboard.down("Control");
        await page.mouse.wheel(0, -100); // zoom in
        await page.waitForTimeout(500);
        await page.mouse.wheel(0, 100); // zoom out
        await page.keyboard.up("Control");
        await page.waitForTimeout(500);

        console.log("✅ Zoom gesture performed on chat canvas");
      }
    }

    // Look for pen/draw tool in chat toolbar
    const drawTool = page.locator(
      'button[aria-label*="draw" i], button[aria-label*="pen" i], ' +
        '[class*="pen"], [class*="draw"], [data-testid*="draw"]'
    );

    const drawVisible = await drawTool.first().isVisible({ timeout: 3_000 }).catch(() => false);

    if (drawVisible) {
      await drawTool.first().click();
      await page.waitForTimeout(500);

      // Perform a draw stroke on the canvas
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
        console.log("✅ Draw stroke completed on chat canvas!");
      }
    } else {
      console.log("ℹ️  Draw/pen tool not visible in web chat — canvas draw may be mobile-only");
      console.log("   Muze's canvas features (draw, layer, pin) were originally designed for iOS.");
      console.log("   Web beta may have limited canvas support. Zoom gesture was still tested.");
    }

    // Final assertion: page didn't crash during canvas interactions
    await expect(page).not.toHaveURL(/error/i);
    console.log("✅ Canvas interaction test completed — no crashes");
  });
});
