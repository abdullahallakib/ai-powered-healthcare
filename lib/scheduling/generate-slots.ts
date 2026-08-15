import { addMinutes, isBefore } from "date-fns";
import type { ExceptionType } from "@/lib/constants";

export type WeeklyScheduleEntry = {
  dayOfWeek: number; // 0 (Sunday) - 6 (Saturday)
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  breakStart?: string;
  breakEnd?: string;
};

export type AvailabilityException = {
  date: string | Date;
  type: ExceptionType;
  startTime?: string;
  endTime?: string;
};

export type SchedulingDoctor = {
  weeklySchedule?: WeeklyScheduleEntry[];
  exceptions?: AvailabilityException[];
  slotDurationMinutes?: number;
};

export type GeneratedSlot = {
  startTime: string;
  endTime: string;
  available: boolean;
};

// Legacy hardcoded behavior (see previous version of components/doctors/book-appointment.tsx):
// Mon-Fri, 09:00-11:30 and 14:00-16:30, in 30-minute steps. Modeled here as a single
// working window (09:00-17:00) with a lunch break (11:30-14:00) so it reuses the same
// generation logic. Used only when a doctor has not configured a weeklySchedule yet.
const DEFAULT_SLOT_DURATION_MINUTES = 30;
const DEFAULT_WEEKLY_SCHEDULE: WeeklyScheduleEntry[] = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: "09:00",
  endTime: "17:00",
  breakStart: "11:30",
  breakEnd: "14:00",
}));

function timeToDate(day: Date, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

function timeStr(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function isSameDate(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function windowSlots(
  day: Date,
  window: { startTime: string; endTime: string; breakStart?: string; breakEnd?: string },
  durationMinutes: number,
  now: Date,
  isToday: boolean,
): string[] {
  const starts: string[] = [];
  const windowStart = timeToDate(day, window.startTime);
  const windowEnd = timeToDate(day, window.endTime);
  const breakStart = window.breakStart ? timeToDate(day, window.breakStart) : null;
  const breakEnd = window.breakEnd ? timeToDate(day, window.breakEnd) : null;

  let cursor = windowStart;
  for (;;) {
    const slotEnd = addMinutes(cursor, durationMinutes);
    if (isBefore(windowEnd, slotEnd)) break;

    const inBreak =
      breakStart && breakEnd ? !isBefore(cursor, breakStart) && isBefore(cursor, breakEnd) : false;

    const isPast = isToday && isBefore(cursor, now);

    if (!inBreak && !isPast) {
      starts.push(timeStr(cursor));
    }

    cursor = slotEnd;
  }

  return starts;
}

/**
 * Generates the set of bookable slots for a doctor on a given date, taking the doctor's
 * weekly schedule, date-specific exceptions, and already-booked start times into account.
 */
export function generateSlotsForDate(
  doctor: SchedulingDoctor,
  date: Date,
  bookedStartTimes: string[],
): GeneratedSlot[] {
  const hasCustomSchedule = Boolean(doctor.weeklySchedule && doctor.weeklySchedule.length > 0);
  const weeklySchedule = hasCustomSchedule ? doctor.weeklySchedule! : DEFAULT_WEEKLY_SCHEDULE;
  const durationMinutes = hasCustomSchedule
    ? doctor.slotDurationMinutes || 20
    : DEFAULT_SLOT_DURATION_MINUTES;

  const dayOfWeek = date.getDay();
  const now = new Date();
  const isToday = isSameDate(date, now);

  const exceptionsForDate = (doctor.exceptions ?? []).filter((e) =>
    isSameDate(new Date(e.date), date),
  );
  const blocking = exceptionsForDate.find((e) => e.type === "HOLIDAY" || e.type === "UNAVAILABLE");
  const extra = exceptionsForDate.find((e) => e.type === "EXTRA");

  const windows: { startTime: string; endTime: string; breakStart?: string; breakEnd?: string }[] =
    [];

  if (!blocking) {
    const scheduleEntry = weeklySchedule.find((w) => w.dayOfWeek === dayOfWeek);
    if (scheduleEntry) windows.push(scheduleEntry);
  }

  if (extra && extra.startTime && extra.endTime) {
    windows.push({ startTime: extra.startTime, endTime: extra.endTime });
  }

  if (windows.length === 0) return [];

  const bookedSet = new Set(bookedStartTimes);
  const startTimes = new Set<string>();
  for (const window of windows) {
    for (const start of windowSlots(date, window, durationMinutes, now, isToday)) {
      startTimes.add(start);
    }
  }

  return Array.from(startTimes)
    .sort()
    .map((startTime) => ({
      startTime,
      endTime: timeStr(addMinutes(timeToDate(date, startTime), durationMinutes)),
      available: !bookedSet.has(startTime),
    }));
}

/** Basic "is this date even open" check for calendar UI, usable on server and client. */
export function isDateBookable(doctor: SchedulingDoctor, date: Date): boolean {
  return generateSlotsForDate(doctor, date, []).length > 0;
}
