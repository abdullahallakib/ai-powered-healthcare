import { z } from "zod";
import { APPOINTMENT_STATUS, CONSULTATION_MODES } from "@/lib/constants";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const createAppointmentSchema = z.object({
  doctorId: z.string().min(1, "Doctor is required"),
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
  startTime: z.string().regex(timeRegex, "Invalid start time"),
  // Accepted for backward compatibility only — the server always recomputes endTime from the
  // doctor's slotDurationMinutes, it never trusts this value.
  endTime: z.string().regex(timeRegex, "Invalid end time").optional(),
  reason: z.string().trim().min(3, "Please describe the reason for your visit").max(500),
  consultationMode: z.enum(CONSULTATION_MODES).optional(),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUS),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().min(3, "Please provide a reason for cancelling").max(500),
});

export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

export const rescheduleAppointmentSchema = z.object({
  date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
  startTime: z.string().regex(timeRegex, "Invalid start time"),
});

export type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>;
