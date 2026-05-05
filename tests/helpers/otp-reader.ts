import { ImapFlow } from "imapflow";

/**
 * Fetches the latest Muze OTP code from Gmail via IMAP.
 *
 * Prerequisites:
 *   1. Enable 2-Step Verification on your Google account
 *   2. Generate an App Password: https://myaccount.google.com/apppasswords
 *   3. Set GMAIL_APP_PASSWORD in .env
 *
 * How it works:
 *   - Connects to Gmail IMAP
 *   - Searches for the latest email from Muze containing a verification code
 *   - Extracts the 6-digit OTP using regex
 *   - Returns the code as a string
 */
export async function fetchMuzeOtp(
  email: string,
  appPassword: string,
  maxWaitMs: number = 60_000,
  pollIntervalMs: number = 5_000
): Promise<string> {
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitMs) {
    const client = new ImapFlow({
      host: "imap.gmail.com",
      port: 993,
      secure: true,
      auth: {
        user: email,
        pass: appPassword,
      },
      logger: false,
    });

    try {
      await client.connect();
      const lock = await client.getMailboxLock("INBOX");

      try {
        // Search for recent Muze emails (last 2 minutes)
        const messages = client.fetch(
          {
            // Search for emails from Muze received recently
            or: [
              { from: "muze" },
              { from: "noreply@muze.so" },
              { from: "no-reply@muze.so" },
              { from: "verify@muze.so" },
              { subject: "verification" },
              { subject: "code" },
              { subject: "OTP" },
              { subject: "Muze" },
            ],
          },
          {
            source: true,
            envelope: true,
            uid: true,
          }
        );

        let latestOtp: string | null = null;
        let latestDate: Date = new Date(0);

        for await (const msg of messages) {
          const msgDate = msg.envelope?.date ?? new Date(0);

          // Only consider emails from the last 3 minutes
          const ageMs = Date.now() - msgDate.getTime();
          if (ageMs > 180_000) continue;

          if (msgDate > latestDate) {
            const body = msg.source?.toString() ?? "";

            // Look for 6-digit code patterns
            const patterns = [
              /(?:verification|code|otp|passcode)[^\d]*(\d{6})/i,
              /(\d{6})[^\d]*(?:verification|code|otp|passcode)/i,
              /\b(\d{6})\b/,
            ];

            for (const pattern of patterns) {
              const match = body.match(pattern);
              if (match?.[1]) {
                latestOtp = match[1];
                latestDate = msgDate;
                break;
              }
            }
          }
        }

        if (latestOtp) {
          console.log(`✅ OTP found: ${latestOtp}`);
          return latestOtp;
        }
      } finally {
        lock.release();
      }

      await client.logout();
    } catch (err: any) {
      console.log(`⚠️  IMAP error: ${err.message}`);
    }

    // Wait before polling again
    console.log(
      `⏳ No OTP yet, retrying in ${pollIntervalMs / 1000}s... (${Math.round((Date.now() - startTime) / 1000)}s elapsed)`
    );
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }

  throw new Error(`Timed out waiting for Muze OTP after ${maxWaitMs / 1000}s`);
}
