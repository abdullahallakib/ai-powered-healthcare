import { z } from "zod";
import { EXCEPTION_TYPES } from "@/lib/constants";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const weeklyScheduleEntrySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z.string().regex(timeRegex, "Invalid start time"),
    endTime: z.string().regex(timeRegex, "Invalid end time"),
    breakStart: z.string().regex(timeRegex, "Invalid break start time").optional(),
    breakEnd: z.string().regex(timeRegex, "Invalid break end time").optional(),
  })
  .refine((v) => v.startTime < v.endTime, {
    message: "Start time must be before end time",
    path: ["endTime"],
  })
  .refine((v) => (v.breakStart == null) === (v.breakEnd == null), {
    message: "Both break start and break end are required together",
    path: ["breakEnd"],
  })
  .refine(
    (v) => {
      if (!v.breakStart || !v.breakEnd) return true;
      return v.breakStart < v.breakEnd && v.breakStart >= v.startTime && v.breakEnd <= v.endTime;
    },
    { message: "Break must fall within the working hours", path: ["breakStart"] },
  );

const availabilityExceptionSchema = z
  .object({
    date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
    type: z.enum(EXCEPTION_TYPES),
    startTime: z.string().regex(timeRegex, "Invalid start time").optional(),
    endTime: z.string().regex(timeRegex, "Invalid end time").optional(),
  })
  .refine(
    (v) => {
      if (v.type !== "EXTRA") return true;
      return Boolean(v.startTime && v.endTime && v.startTime < v.endTime);
    },
    { message: "Extra availability requires a valid start and end time", path: ["startTime"] },
  );

export const availabilitySchema = z.object({
  weeklySchedule: z.array(weeklyScheduleEntrySchema).default([]),
  exceptions: z.array(availabilityExceptionSchema).default([]),
  slotDurationMinutes: z.coerce.number().int().min(5).max(240).default(20),
  maxAppointmentsPerDay: z.coerce.number().int().min(1).optional(),
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;
