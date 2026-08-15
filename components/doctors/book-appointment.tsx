"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConsultationMode } from "@/lib/constants";

type Slot = { startTime: string; endTime: string; available: boolean };

const modeLabel: Record<string, string> = {
  IN_PERSON: "In-person",
  ONLINE: "Online",
};

function nextDays(count: number) {
  const days = [];
  const today = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

export function BookAppointment({
  doctorId,
  doctorName,
  consultationMode,
}: {
  doctorId: string;
  doctorName: string;
  consultationMode: ConsultationMode;
}) {
  const { data: session } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const days = useMemo(() => nextDays(14), []);
  const [selectedDate, setSelectedDate] = useState<Date>(() => days[0]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"IN_PERSON" | "ONLINE">(
    consultationMode === "ONLINE" ? "ONLINE" : "IN_PERSON",
  );
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSlots() {
      setLoadingSlots(true);
      setSelectedTime(null);
      try {
        const res = await fetch(
          `/api/doctors/${doctorId}/slots?date=${selectedDate.toISOString()}`,
        );
        const json = await res.json();
        if (!cancelled) setSlots(json.data?.slots ?? []);
      } catch {
        if (!cancelled) setSlots([]);
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, doctorId]);

  async function handleBook() {
    if (!session?.user) {
      router.push(`/login?callbackUrl=/doctors`);
      return;
    }
    if (session.user.role !== "PATIENT") {
      toast.error("Only patients can book appointments");
      return;
    }
    if (!selectedDate || !selectedTime || reason.trim().length < 3) {
      toast.error("Please choose a date, time, and reason for your visit");
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doctorId,
        date: selectedDate.toISOString(),
        startTime: selectedTime,
        reason,
        ...(consultationMode === "BOTH" ? { consultationMode: mode } : {}),
      }),
    });
    const json = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      toast.error(json.error || "Could not book appointment");
      return;
    }

    toast.success(`Appointment requested with Dr. ${doctorName}`);
    setOpen(false);
    setReason("");
    setSelectedTime(null);
    router.push("/dashboard");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="lg" className="w-full" />}>
        <CalendarDays className="size-4" />
        Book Appointment
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book with Dr. {doctorName}</DialogTitle>
          <DialogDescription>Choose a date and time that works for you.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="mb-2 block">Select a date</Label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {days.map((d) => {
                const active = selectedDate?.toDateString() === d.toDateString();
                return (
                  <button
                    key={d.toISOString()}
                    onClick={() => setSelectedDate(d)}
                    className={cn(
                      "flex shrink-0 flex-col items-center rounded-lg border px-3 py-2 text-xs transition-colors",
                      active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                    )}
                  >
                    <span>{d.toLocaleDateString(undefined, { weekday: "short" })}</span>
                    <span className="text-sm font-semibold">{d.getDate()}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label className="mb-2 block">Select a time</Label>
            {loadingSlots ? (
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-9" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <p className="text-sm text-muted-foreground">No slots available on this date.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot.startTime}
                    disabled={!slot.available}
                    onClick={() => setSelectedTime(slot.startTime)}
                    className={cn(
                      "rounded-md border px-2 py-1.5 text-xs font-medium transition-colors",
                      !slot.available && "cursor-not-allowed opacity-40 line-through",
                      slot.available && selectedTime === slot.startTime && "border-primary bg-primary text-primary-foreground",
                      slot.available && selectedTime !== slot.startTime && "hover:bg-accent",
                    )}
                  >
                    {slot.startTime}
                  </button>
                ))}
              </div>
            )}
          </div>

          {consultationMode === "BOTH" && (
            <div>
              <Label className="mb-2 block">Consultation mode</Label>
              <Select value={mode} onValueChange={(v) => setMode((v as "IN_PERSON" | "ONLINE") ?? "IN_PERSON")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_PERSON">{modeLabel.IN_PERSON}</SelectItem>
                  <SelectItem value="ONLINE">{modeLabel.ONLINE}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label htmlFor="reason" className="mb-2 block">
              Reason for visit
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe your symptoms or reason for consultation"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleBook} disabled={submitting} className="w-full">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            Confirm Booking
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
