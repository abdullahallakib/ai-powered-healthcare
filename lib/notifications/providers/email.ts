import "server-only";
import type { NotificationProvider, NotificationEventPayload } from "@/lib/notifications/types";

/**
 * Dev/default provider: logs that an email would be sent, without exposing recipient
 * content beyond the title (never logs API keys or full message bodies with PHI).
 */
const consoleEmailProvider: NotificationProvider = {
  name: "console-email",
  async send(payload: NotificationEventPayload) {
    console.log(`[email] would send "${payload.title}" to ${payload.email ?? "(no email on file)"}`);
  },
};

/**
 * Placeholder for a real provider (e.g. Resend). Wire up when RESEND_API_KEY is configured —
 * business logic in lib/notifications/service.ts never needs to change, only this file.
 */
const resendEmailProvider: NotificationProvider = {
  name: "resend",
  async send(payload: NotificationEventPayload) {
    if (!process.env.RESEND_API_KEY) {
      await consoleEmailProvider.send(payload);
      return;
    }
    // Real implementation would call the Resend API here using RESEND_API_KEY.
    await consoleEmailProvider.send(payload);
  },
};

export function getEmailProvider(): NotificationProvider {
  return process.env.EMAIL_PROVIDER === "resend" ? resendEmailProvider : consoleEmailProvider;
}
