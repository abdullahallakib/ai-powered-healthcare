"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { EXCEPTION_TYPES } from "@/lib/constants";
import { availabilitySchema } from "@/lib/validations/availability";
import type { SerializedAvailability } from "@/lib/types";
import { Loader2, Plus, Trash2, CalendarIcon } from "lucide-react";

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const SLOT_DURATIONS = [10, 15, 20, 30, 45, 60];

const EXCEPTION_TYPE_LABELS: Record<string, string> = {
  HOLIDAY: "Holiday (no slots)",
  UNAVAILABLE: "Unavailable (no slots)",
  EXTRA: "Extra availability",
};

type DayRow = {
  enabled: boolean;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
};

type ExceptionRow = {
  key: string;
  date: Date | undefined;
  type: "HOLIDAY" | "UNAVAILABLE" | "EXTRA";
  startTime: string;
  endTime: string;
};

function buildInitialDays(availability: SerializedAvailability): DayRow[] {
  return DAY_LABELS.map((_, dayOfWeek) => {
    const entry = availability.weeklySchedule.find((w) => w.dayOfWeek === dayOfWeek);
    return {
      enabled: Boolean(entry),
      startTime: entry?.startTime ?? "09:00",
      endTime: entry?.endTime ?? "17:00",
      breakStart: entry?.breakStart ?? "",
      breakEnd: entry?.breakEnd ?? "",
    };
  });
}

function buildInitialExceptions(availability: SerializedAvailability): ExceptionRow[] {
  return availability.exceptions.map((e, i) => ({
    key: `existing-${i}`,
    date: new Date(e.date),
    type: e.type,
    startTime: e.startTime ?? "",
    endTime: e.endTime ?? "",
  }));
}

export function AvailabilityForm({ availability }: { availability: SerializedAvailability }) {
  const router = useRouter();
  const [days, setDays] = useState<DayRow[]>(() => buildInitialDays(availability));
  const [exceptions, setExceptions] = useState<ExceptionRow[]>(() =>
    buildInitialExceptions(availability),
  );
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(
    String(availability.slotDurationMinutes || 20),
  );
  const [maxAppointmentsPerDay, setMaxAppointmentsPerDay] = useState(
    availability.maxAppointmentsPerDay?.toString() ?? "",
  );
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [newException, setNewException] = useState<ExceptionRow>({
    key: "new",
    date: undefined,
    type: "HOLIDAY",
    startTime: "",
    endTime: "",
  });

  function updateDay(index: number, patch: Partial<DayRow>) {
    setDays((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  }

  function addException() {
    if (!newException.date) {
      toast.error("Choose a date for the exception");
      return;
    }
    if (
      newException.type === "EXTRA" &&
      (!newException.startTime || !newException.endTime)
    ) {
      toast.error("Extra availability needs a start and end time");
      return;
    }
    setExceptions((prev) => [...prev, { ...newException, key: `new-${Date.now()}` }]);
    setNewException({ key: "new", date: undefined, type: "HOLIDAY", startTime: "", endTime: "" });
  }

  function removeException(key: string) {
    setExceptions((prev) => prev.filter((e) => e.key !== key));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const payload = {
      weeklySchedule: days
        .map((d, dayOfWeek) => ({ ...d, dayOfWeek }))
        .filter((d) => d.enabled)
        .map((d) => ({
          dayOfWeek: d.dayOfWeek,
          startTime: d.startTime,
          endTime: d.endTime,
          ...(d.breakStart && d.breakEnd
            ? { breakStart: d.breakStart, breakEnd: d.breakEnd }
            : {}),
        })),
      exceptions: exceptions.map((e) => ({
        date: e.date!.toISOString(),
        type: e.type,
        ...(e.type === "EXTRA" ? { startTime: e.startTime, endTime: e.endTime } : {}),
      })),
      slotDurationMinutes: Number(slotDurationMinutes),
      maxAppointmentsPerDay: maxAppointmentsPerDay ? Number(maxAppointmentsPerDay) : undefined,
    };

    const parsed = availabilitySchema.safeParse(payload);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[issue.path.join(".")] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Please fix the highlighted errors");
      return;
    }
    setErrors({});
    setLoading(true);

    const res = await fetch("/api/doctors/me/availability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      toast.error(json.error || "Could not save availability");
      return;
    }

    toast.success("Availability saved");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section>
        <h3 className="mb-3 font-semibold">Weekly schedule</h3>
        <div className="space-y-3">
          {days.map((day, i) => (
            <Card key={i} className={!day.enabled ? "opacity-60" : undefined}>
              <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <div className="flex w-36 shrink-0 items-center gap-3">
                  <Switch
                    checked={day.enabled}
                    onCheckedChange={(checked) => updateDay(i, { enabled: Boolean(checked) })}
                  />
                  <span className="text-sm font-medium">{DAY_LABELS[i]}</span>
                </div>

                {day.enabled && (
                  <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Start</Label>
                      <Input
                        type="time"
                        value={day.startTime}
                        onChange={(e) => updateDay(i, { startTime: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">End</Label>
                      <Input
                        type="time"
                        value={day.endTime}
                        onChange={(e) => updateDay(i, { endTime: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Break start</Label>
                      <Input
                        type="time"
                        value={day.breakStart}
                        onChange={(e) => updateDay(i, { breakStart: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Break end</Label>
                      <Input
                        type="time"
                        value={day.breakEnd}
                        onChange={(e) => updateDay(i, { breakEnd: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        {errors["weeklySchedule"] && (
          <p className="mt-2 text-sm text-destructive">{errors["weeklySchedule"]}</p>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Slot duration</Label>
          <Select value={slotDurationMinutes} onValueChange={(v) => setSlotDurationMinutes(v ?? "20")}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SLOT_DURATIONS.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m} minutes
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxPerDay">Max appointments per day (optional)</Label>
          <Input
            id="maxPerDay"
            type="number"
            min={1}
            value={maxAppointmentsPerDay}
            onChange={(e) => setMaxAppointmentsPerDay(e.target.value)}
            placeholder="No limit"
          />
        </div>
      </section>

      <section>
        <h3 className="mb-3 font-semibold">Exceptions</h3>
        <p className="mb-3 text-sm text-muted-foreground">
          Add holidays, days off, or extra one-off availability for a specific date.
        </p>

        {exceptions.length > 0 && (
          <div className="mb-4 space-y-2">
            {exceptions.map((ex) => (
              <div
                key={ex.key}
                className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium">
                    {ex.date ? format(ex.date, "PPP") : ""}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    — {EXCEPTION_TYPE_LABELS[ex.type]}
                    {ex.type === "EXTRA" && ex.startTime && ex.endTime
                      ? ` (${ex.startTime}–${ex.endTime})`
                      : ""}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeException(ex.key)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Date</Label>
            <Popover>
              <PopoverTrigger
                render={<Button type="button" variant="outline" className="w-full justify-start sm:w-40" />}
              >
                <CalendarIcon className="size-4" />
                {newException.date ? format(newException.date, "PP") : "Pick a date"}
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={newException.date}
                  onSelect={(d) => setNewException((prev) => ({ ...prev, date: d }))}
                  disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Type</Label>
            <Select
              value={newException.type}
              onValueChange={(v) =>
                setNewException((prev) => ({
                  ...prev,
                  type: (v as ExceptionRow["type"]) ?? "HOLIDAY",
                }))
              }
            >
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXCEPTION_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {EXCEPTION_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {newException.type === "EXTRA" && (
            <>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Start</Label>
                <Input
                  type="time"
                  value={newException.startTime}
                  onChange={(e) =>
                    setNewException((prev) => ({ ...prev, startTime: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">End</Label>
                <Input
                  type="time"
                  value={newException.endTime}
                  onChange={(e) =>
                    setNewException((prev) => ({ ...prev, endTime: e.target.value }))
                  }
                />
              </div>
            </>
          )}

          <Button type="button" variant="outline" onClick={addException}>
            <Plus className="size-4" />
            Add
          </Button>
        </div>
      </section>

      <Button type="submit" disabled={loading}>
        {loading && <Loader2 className="size-4 animate-spin" />}
        Save availability
      </Button>
    </form>
  );
}
