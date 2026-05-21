# Muze.so – Playwright Automation Suite

End-to-end test automation for [Muze.so](https://muze.so) covering authentication, messaging, and canvas interactions.

## Project Structure

```
├── src/                        # Shared source code (not tests)
│   ├── config/                 # Environment, selectors, constants
│   │   ├── env.ts              # Centralized env variable access
│   │   ├── selectors.ts        # All UI selectors in one place
│   │   └── index.ts
│   ├── data/                   # Test data factories and constants
│   │   ├── test-data.ts
│   │   └── index.ts
│   ├── fixtures/               # Playwright custom fixtures
│   │   ├── test.fixture.ts     # Page object injection
│   │   └── index.ts
│   ├── helpers/                # Utilities (IMAP OTP reader, etc.)
│   │   ├── otp-reader.ts
│   │   └── index.ts
│   └── pages/                  # Page Object Model
│       ├── base.page.ts        # Shared navigation/assertions
│       ├── auth.page.ts        # Sign-in, OTP, login
│       ├── profile.page.ts     # User profiles, follow
│       ├── chat.page.ts        # Messaging, encryption, canvas
│       └── index.ts
├── tests/                      # Test specs (organized by feature)
│   ├── auth/
│   │   └── login.spec.ts
│   ├── messaging/
│   │   └── send-message.spec.ts
│   ├── canvas/
│   │   └── canvas-interactions.spec.ts
│   └── auth.setup.ts           # Login setup (runs once, saves state)
├── playwright.config.ts
├── tsconfig.json
└── .env.example
```

## Quick Start

```bash
# Install dependencies
npm install

# Copy env template and fill in your credentials
cp .env.example .env

# Run all tests
npm test

# Run headed (see the browser)
npm run test:headed

# Run by tag
npm run test:auth
npm run test:messaging
npm run test:canvas
npm run test:smoke
```

## Architecture Decisions

| Pattern | Why |
|---------|-----|
| **Page Object Model** | UI changes only need updates in `src/pages/`, not in every spec |
| **Custom Fixtures** | Page objects injected automatically — no boilerplate in tests |
| **Centralized Selectors** | When Muze ships a new UI, update `src/config/selectors.ts` once |
| **Auth Setup Project** | Login runs once, state is reused across all specs |
| **Tag-based Execution** | Run `@smoke` in CI, `@regression` nightly, `@canvas` when needed |
| **Feature Folders** | New features = new folder under `tests/`. Self-contained and obvious |
| **Env Config Module** | Single `env` import with validation, no `process.env` scattered everywhere |

## Adding a New Feature

1. **Create a page object** in `src/pages/` (extend `BasePage`)
2. **Export it** from `src/pages/index.ts`
3. **Add a fixture** in `src/fixtures/test.fixture.ts`
4. **Create a spec folder** under `tests/your-feature/`
5. **Write specs** using `import { test, expect } from "../../src/fixtures"`
6. **Tag tests** with `@yourFeature` for selective runs

## Running in CI

The config auto-detects `CI` environment:
- Adds GitHub Actions reporter
- Enables 1 retry on failure
- Reports are generated but not opened

```yaml
# Example GitHub Actions step
- run: npx playwright install --with-deps
- run: npm test
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `BASE_URL` | App URL (default: `https://muze.so`) |
| `MUZE_EMAIL` | Gmail address for OTP login |
| `GMAIL_APP_PASSWORD` | Gmail app password for IMAP |
| `TEST_RECIPIENT` | Username to send messages to |
| `CHAT_PIN` | Encryption PIN for secure chats |
