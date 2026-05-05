# Muze.so Beta — Playwright E2E Automation

Fully automated end-to-end test for [Muze.so](https://muze.so) covering **Login → Messaging → Canvas** in a single browser flow.

**Highlight:** OTP-based login is fully automated — fetches the verification code from Gmail via IMAP. Zero manual steps.

---

## Quick Start

```bash
npm install
npx playwright install chromium
cp .env.example .env   # fill in your credentials
npm run test:headed     # runs all 7 tests with visible browser
```

---

## Test Flow (Single Browser, Sequential)

| Step | Test | Assertion |
|------|------|-----------|
| 1 | Sign-in modal renders | Email input + Google option visible |
| 2 | Invalid email rejected | OTP fields do NOT appear |
| 3 | Full login (email → OTP) | OTP auto-fetched from Gmail, SIGN IN button disappears |
| 4 | Navigate to profile → Message | Message button clicked (Follow first if needed) |
| 5 | Enter encryption PIN | Secure chat unlocked |
| 6 | Send text message | Sent message appears in chat |
| 7 | [BONUS] Canvas interaction | Zoom gesture on chat canvas, draw tool detection |

All steps run in **one browser instance** — no restarts, no session files.

---

## How OTP Automation Works

```
Email submitted → OTP email arrives → Gmail IMAP fetches it → digits typed → logged in
```

`tests/helpers/otp-reader.ts` connects to Gmail IMAP, polls for the latest Muze verification email (up to 60s), extracts the 6-digit code via regex, and returns it.

**Setup:** [Enable 2-Step Verification](https://myaccount.google.com/security) → [Generate App Password](https://myaccount.google.com/apppasswords) → add to `.env`

---

## Project Structure

```
tests/
├── muze-e2e.spec.ts         # All 7 test steps in one file
└── helpers/
    └── otp-reader.ts        # Gmail IMAP OTP fetcher
playwright.config.ts         # Playwright config
.env.example                 # Environment template
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `MUZE_EMAIL` | Muze.so account email (Gmail) |
| `GMAIL_APP_PASSWORD` | Gmail App Password for IMAP access |
| `TEST_RECIPIENT` | Username to message (default: `4ma4caan4c`) |
| `CHAT_PIN` | Encryption PIN for secure chats (default: `111000`) |

---

## Flakiness Notes

| Area | Risk | Mitigation |
|------|------|-----------|
| OTP email delay | Gmail delivery 5-30s | Polls every 5s, 60s timeout |
| PIN input | No standard input selectors | Coordinate-based click relative to Unlock button |
| Message send | WebSocket delivery timing | 15s assertion timeout |
| Canvas (bonus) | Draw/zoom features may be mobile-only | Graceful skip with documentation if not available |
| Chat encryption modal | May not appear on subsequent runs | Conditional — skips if already unlocked |

---

## Commands

```bash
npm run test:headed   # Run with visible browser (recommended)
npm test              # Run headless
npm run report        # Open HTML test report
```

---

## Tech Stack

- **Playwright Test** — TypeScript
- **imapflow** — Gmail IMAP for automated OTP
- **Chromium** — Desktop viewport
