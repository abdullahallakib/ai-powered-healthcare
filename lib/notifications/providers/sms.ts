import "server-only";
import type { NotificationProvider, NotificationEventPayload } from "@/lib/notifications/types";

const consoleSmsProvider: NotificationProvider = {
  name: "console-sms",
  async send(payload: NotificationEventPayload) {
    console.log(`[sms] would send "${payload.title}" to ${payload.phone ?? "(no phone on file)"}`);
  },
};

/**
 * Placeholder for a real SMS provider. Wire up when SMS_API_KEY is configured —
 * business logic in lib/notifications/service.ts never needs to change, only this file.
 */
const apiSmsProvider: NotificationProvider = {
  name: "sms-api",
  async send(payload: NotificationEventPayload) {
    if (!process.env.SMS_API_KEY) {
      await consoleSmsProvider.send(payload);
      return;
    }
    // Real implementation would call the configured SMS API here using SMS_API_KEY.
    await consoleSmsProvider.send(payload);
  },
};

export function getSmsProvider(): NotificationProvider {
  return process.env.SMS_PROVIDER === "api" ? apiSmsProvider : consoleSmsProvider;
}
