import type { NotificationType } from "@/lib/constants";

export type NotificationEventPayload = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  relatedAppointmentId?: string;
  /** Recipient's email/phone, when known — used by the email/SMS providers. Never logged. */
  email?: string;
  phone?: string;
};

export interface NotificationProvider {
  name: string;
  send(payload: NotificationEventPayload): Promise<void>;
}
