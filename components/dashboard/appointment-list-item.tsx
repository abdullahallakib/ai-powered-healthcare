"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CalendarDays, Clock, Loader2, CalendarClock, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AppointmentStatus, PaymentStatus } from "@/lib/constants";
import { ReviewDialog } from "@/components/dashboard/review-dialog";

type Props = {
  id: string;
  doctorId: string;
  name: string;
  subtitle?: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  reason: string;
  viewer: "PATIENT" | "DOCTOR";
  hasReview?: boolean;
  paymentStatus?: PaymentStatus;
  feeSnapshot?: number;
};

// "CANCELLED" is intentionally excluded here — cancelling (for any viewer) goes through the
// dedicated cancel dialog below, which requires a reason and calls PATCH /appointments/[id]/cancel.
const doctorTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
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

type Slot = { startTime: string; endTime: string; available: boolean };

export function AppointmentListItem({
  id,
  doctorId,
  name,
  subtitle,
  date,
  startTime,
  endTime,
  status,
  reason,
  viewer,
  hasReview,
  paymentStatus,
  feeSnapshot,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  async function handlePay() {
    setPaying(true);
    const res = await fetch(`/api/appointments/${id}/pay`, { method: "PATCH" });
    const json = await res.json();
    setPaying(false);

    if (!res.ok) {
      toast.error(json.error || "Payment could not be completed");
      return;
    }

    toast.success("Payment successful");
    router.refresh();
  }

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const days = useMemo(() => nextDays(14), []);
  const [selectedDate, setSelectedDate] = useState<Date>(() => days[0]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function updateStatus(newStatus: AppointmentStatus) {
    setLoading(newStatus);
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    const json = await res.json();
    setLoading(null);

    if (!res.ok) {
      toast.error(json.error || "Could not update appointment");
      return;
    }

    toast.success("Appointment updated");
    router.refresh();
  }

  async function handleCancel() {
    if (cancelReason.trim().length < 3) {
      toast.error("Please provide a reason (at least 3 characters)");
      return;
    }
    setCancelling(true);
    const res = await fetch(`/api/appointments/${id}/cancel`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: cancelReason }),
    });
    const json = await res.json();
    setCancelling(false);

    if (!res.ok) {
      toast.error(json.error || "Could not cancel appointment");
      return;
    }

    toast.success("Appointment cancelled");
    setCancelOpen(false);
    setCancelReason("");
    router.refresh();
  }

  useEffect(() => {
    if (!rescheduleOpen) return;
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
  }, [rescheduleOpen, selectedDate, doctorId]);

  async function handleReschedule() {
    if (!selectedTime) {
      toast.error("Please choose a new time slot");
      return;
    }
    setRescheduling(true);
    const res = await fetch(`/api/appointments/${id}/reschedule`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: selectedDate.toISOString(), startTime: selectedTime }),
    });
    const json = await res.json();
    setRescheduling(false);

    if (!res.ok) {
      toast.error(json.error || "Could not reschedule appointment");
      return;
    }

    toast.success("Appointment rescheduled");
    setRescheduleOpen(false);
    setSelectedTime(null);
    router.refresh();
  }

  const canCancel = ["PENDING", "CONFIRMED"].includes(status);
  const canReschedule = ["PENDING", "CONFIRMED"].includes(status);
  const doctorActions = viewer === "DOCTOR" ? doctorTransitions[status] : [];
  const canReview = viewer === "PATIENT" && status === "COMPLETED" && !hasReview;
  const canPay =
    viewer === "PATIENT" &&
    paymentStatus === "UNPAID" &&
    ["PENDING", "CONFIRMED"].includes(status);

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Avatar className="size-10">
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{name}</p>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3" />
                {new Date(date).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {startTime} – {endTime}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground line-clamp-1">{reason}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <StatusBadge status={status} />

          {canPay && (
            <Button variant="default" size="sm" disabled={paying} onClick={handlePay}>
              {paying ? <Loader2 className="size-3.5 animate-spin" /> : <CreditCard className="size-3.5" />}
              Pay{feeSnapshot ? ` $${feeSnapshot}` : ""}
            </Button>
          )}

          {canReschedule && (
            <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                <CalendarClock className="size-3.5" />
                Reschedule
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Reschedule appointment</DialogTitle>
                  <DialogDescription>Choose a new date and time.</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div>
                    <Label className="mb-2 block">Select a date</Label>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {days.map((d) => {
                        const active = selectedDate.toDateString() === d.toDateString();
                        return (
                          <button
                            type="button"
                            key={d.toISOString()}
                            onClick={() => setSelectedDate(d)}
                            className={cn(
                              "flex shrink-0 flex-col items-center rounded-lg border px-3 py-2 text-xs transition-colors",
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "hover:bg-accent",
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
                      <p className="text-sm text-muted-foreground">
                        No slots available on this date.
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {slots.map((slot) => (
                          <button
                            type="button"
                            key={slot.startTime}
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.startTime)}
                            className={cn(
                              "rounded-md border px-2 py-1.5 text-xs font-medium transition-colors",
                              !slot.available && "cursor-not-allowed opacity-40 line-through",
                              slot.available &&
                                selectedTime === slot.startTime &&
                                "border-primary bg-primary text-primary-foreground",
                              slot.available &&
                                selectedTime !== slot.startTime &&
                                "hover:bg-accent",
                            )}
                          >
                            {slot.startTime}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <DialogFooter>
                  <Button onClick={handleReschedule} disabled={rescheduling} className="w-full">
                    {rescheduling && <Loader2 className="size-4 animate-spin" />}
                    Confirm New Time
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {canCancel && (
            <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>Cancel</DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Cancel appointment</DialogTitle>
                  <DialogDescription>
                    Please let us know why you&apos;re cancelling this appointment.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                  <Label htmlFor="cancel-reason">Reason</Label>
                  <Textarea
                    id="cancel-reason"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="e.g. I'm no longer available at this time"
                    rows={3}
                  />
                </div>
                <DialogFooter>
                  <Button
                    variant="destructive"
                    onClick={handleCancel}
                    disabled={cancelling}
                    className="w-full"
                  >
                    {cancelling && <Loader2 className="size-4 animate-spin" />}
                    Confirm Cancellation
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {canReview && (
            <ReviewDialog appointmentId={id} doctorName={name.replace(/^Dr\.\s*/, "")} />
          )}
          {hasReview && viewer === "PATIENT" && status === "COMPLETED" && (
            <span className="text-xs text-muted-foreground">Reviewed</span>
          )}

          {doctorActions.map((action) => (
            <Button
              key={action}
              variant={action === "CANCELLED" ? "outline" : "default"}
              size="sm"
              disabled={loading !== null}
              onClick={() => updateStatus(action)}
            >
              {loading === action && <Loader2 className="size-3.5 animate-spin" />}
              {action === "CONFIRMED" && "Confirm"}
              {action === "COMPLETED" && "Mark Completed"}
              {action === "CANCELLED" && "Cancel"}
              {action === "NO_SHOW" && "Mark No-Show"}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
