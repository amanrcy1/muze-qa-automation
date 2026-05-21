/**
 * Centralized selector registry.
 *
 * When Muze changes their UI, update selectors HERE instead of hunting
 * through dozens of spec files. Each page object references this registry.
 */

export const selectors = {
  auth: {
    signInButton: 'role=button[name=/sign in/i]',
    emailInput: 'input[type="email"], input[placeholder*="email" i], input[name="email"]',
    continueButton: 'button[type="submit"], button:has-text("Continue")',
    otpFields: 'input[maxlength="1"]',
    verifyButton: 'button[type="submit"], button:has-text("Continue"), button:has-text("Verify")',
    googleButton: 'button:has-text("Google"), [aria-label*="Google" i]',
  },

  messaging: {
    messageButton: 'button:has-text("Message")',
    followButton: 'button:has-text("Follow")',
    messageInput:
      'textarea, [contenteditable="true"], ' +
      'input[placeholder*="message" i], input[placeholder*="type" i], ' +
      'input[placeholder*="write" i], [role="textbox"]',
    sendButton: 'button[aria-label*="send" i], button:has-text("Send")',
  },

  chat: {
    unlockButton: 'role=button[name=/unlock/i]',
    chatArea:
      '[class*="chat"], [class*="message-list"], [class*="conversation"], ' +
      '[class*="canvas"], main, [role="main"]',
  },

  canvas: {
    drawTool:
      'button[aria-label*="draw" i], button[aria-label*="pen" i], ' +
      '[class*="pen"], [class*="draw"], [data-testid*="draw"]',
  },
} as const;
