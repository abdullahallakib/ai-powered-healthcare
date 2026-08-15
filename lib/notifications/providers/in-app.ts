import { Notification } from "@/lib/models/Notification";
import type { NotificationProvider, NotificationEventPayload } from "@/lib/notifications/types";

export const inAppProvider: NotificationProvider = {
  name: "in-app",
  async send(payload: NotificationEventPayload) {
    await Notification.create({
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      relatedAppointmentId: payload.relatedAppointmentId,
    });
  },
};
