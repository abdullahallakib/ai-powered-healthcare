import "server-only";
import { inAppProvider } from "@/lib/notifications/providers/in-app";
import { getEmailProvider } from "@/lib/notifications/providers/email";
import { getSmsProvider } from "@/lib/notifications/providers/sms";
import type { NotificationEventPayload } from "@/lib/notifications/types";

/**
 * Fans a notification event out to every enabled provider. In-app is always on;
 * email/SMS are always "enabled" in the sense that they run, but they no-op down to
 * console logging until a real provider is configured via EMAIL_PROVIDER/SMS_PROVIDER.
 * Callers (appointment/verification routes) depend only on this module, never on a
 * specific provider — swapping providers later requires no changes here.
 */
export const NotificationService = {
  async send(payload: NotificationEventPayload): Promise<void> {
    const providers = [inAppProvider, getEmailProvider(), getSmsProvider()];
    await Promise.all(
      providers.map((provider) =>
        provider.send(payload).catch((err) => {
          console.error(`[notifications] ${provider.name} failed to send`, err);
        }),
      ),
    );
  },
};
