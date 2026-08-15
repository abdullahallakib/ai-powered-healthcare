import "server-only";
import { NotificationService } from "@/lib/notifications/service";
import type { IUser } from "@/lib/models/User";
import type { IAppointment } from "@/lib/models/Appointment";
import type { AppointmentStatus } from "@/lib/constants";

type RecipientUser = Pick<IUser, "_id" | "email" | "phone"> & { _id: unknown };

function recipientId(user: RecipientUser) {
  return String(user._id);
}

function formatWhen(appointment: Pick<IAppointment, "date" | "startTime">) {
  const dateLabel = new Date(appointment.date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${dateLabel} at ${appointment.startTime}`;
}

export async function notifyAppointmentBooked(
  appointment: Pick<IAppointment, "_id" | "date" | "startTime">,
  patientUser: RecipientUser,
  doctorUser: RecipientUser,
) {
  const when = formatWhen(appointment);
  await Promise.all([
    NotificationService.send({
      userId: recipientId(patientUser),
      type: "APPOINTMENT_BOOKED",
      title: "Appointment requested",
      body: `Your appointment request for ${when} has been sent to the doctor.`,
      relatedAppointmentId: String(appointment._id),
      email: patientUser.email,
      phone: patientUser.phone,
    }),
    NotificationService.send({
      userId: recipientId(doctorUser),
      type: "APPOINTMENT_BOOKED",
      title: "New appointment request",
      body: `You have a new appointment request for ${when}.`,
      relatedAppointmentId: String(appointment._id),
      email: doctorUser.email,
      phone: doctorUser.phone,
    }),
  ]);
}

export async function notifyAppointmentStatusChanged(
  appointment: Pick<IAppointment, "_id" | "date" | "startTime">,
  status: AppointmentStatus,
  patientUser: RecipientUser,
  doctorUser: RecipientUser,
) {
  const when = formatWhen(appointment);
  // The notification type enum only distinguishes booked/confirmed/cancelled/rescheduled;
  // COMPLETED and NO_SHOW transitions are reported under APPOINTMENT_CONFIRMED with a
  // status-specific title/body rather than growing the enum for two rare status values.
  const type = "APPOINTMENT_CONFIRMED" as const;
  const statusLabel = status.charAt(0) + status.slice(1).toLowerCase().replace("_", "-");

  await Promise.all([
    NotificationService.send({
      userId: recipientId(patientUser),
      type,
      title: `Appointment ${statusLabel.toLowerCase()}`,
      body: `Your appointment for ${when} is now ${statusLabel.toLowerCase()}.`,
      relatedAppointmentId: String(appointment._id),
      email: patientUser.email,
      phone: patientUser.phone,
    }),
    NotificationService.send({
      userId: recipientId(doctorUser),
      type,
      title: `Appointment ${statusLabel.toLowerCase()}`,
      body: `The appointment for ${when} is now ${statusLabel.toLowerCase()}.`,
      relatedAppointmentId: String(appointment._id),
      email: doctorUser.email,
      phone: doctorUser.phone,
    }),
  ]);
}

export async function notifyAppointmentCancelled(
  appointment: Pick<IAppointment, "_id" | "date" | "startTime">,
  patientUser: RecipientUser,
  doctorUser: RecipientUser,
  reason: string,
) {
  const when = formatWhen(appointment);
  await Promise.all([
    NotificationService.send({
      userId: recipientId(patientUser),
      type: "APPOINTMENT_CANCELLED",
      title: "Appointment cancelled",
      body: `Your appointment for ${when} was cancelled. Reason: ${reason}`,
      relatedAppointmentId: String(appointment._id),
      email: patientUser.email,
      phone: patientUser.phone,
    }),
    NotificationService.send({
      userId: recipientId(doctorUser),
      type: "APPOINTMENT_CANCELLED",
      title: "Appointment cancelled",
      body: `The appointment for ${when} was cancelled. Reason: ${reason}`,
      relatedAppointmentId: String(appointment._id),
      email: doctorUser.email,
      phone: doctorUser.phone,
    }),
  ]);
}

export async function notifyAppointmentRescheduled(
  appointment: Pick<IAppointment, "_id" | "date" | "startTime">,
  patientUser: RecipientUser,
  doctorUser: RecipientUser,
) {
  const when = formatWhen(appointment);
  await Promise.all([
    NotificationService.send({
      userId: recipientId(patientUser),
      type: "APPOINTMENT_RESCHEDULED",
      title: "Appointment rescheduled",
      body: `Your appointment has been rescheduled to ${when}.`,
      relatedAppointmentId: String(appointment._id),
      email: patientUser.email,
      phone: patientUser.phone,
    }),
    NotificationService.send({
      userId: recipientId(doctorUser),
      type: "APPOINTMENT_RESCHEDULED",
      title: "Appointment rescheduled",
      body: `An appointment has been rescheduled to ${when}.`,
      relatedAppointmentId: String(appointment._id),
      email: doctorUser.email,
      phone: doctorUser.phone,
    }),
  ]);
}

export async function notifyDoctorVerificationResult(
  doctorUser: RecipientUser,
  status: "VERIFIED" | "REJECTED",
) {
  const approved = status === "VERIFIED";
  await NotificationService.send({
    userId: recipientId(doctorUser),
    type: "DOCTOR_VERIFICATION_RESULT",
    title: approved ? "Your profile has been verified" : "Verification was not approved",
    body: approved
      ? "Your doctor profile is now verified and visible in the public directory."
      : "Your doctor profile verification was not approved. Please review and update your profile.",
    email: doctorUser.email,
    phone: doctorUser.phone,
  });
}
