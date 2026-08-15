import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { getDoctorAppointments } from "@/lib/data/appointments";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { AppointmentListItem } from "@/components/dashboard/appointment-list-item";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  CalendarClock,
  CalendarDays,
  DollarSign,
  Users,
  UserCog,
  Settings2,
  Clock,
} from "lucide-react";
import type { SerializedAppointment } from "@/lib/types";

export const metadata: Metadata = { title: "Doctor Dashboard" };

const PROFILE_FIELDS = [
  "specialization",
  "qualifications",
  "experience",
  "bio",
  "consultationFee",
  "city",
] as const;

export default async function DoctorDashboard() {
  const session = await auth();
  const user = session!.user;
  const { profile, appointments } = await getDoctorAppointments(user.id);

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={UserCog}
          title="Complete your doctor profile"
          description="Set up your specialization, experience, and consultation details so patients can find and book you. Your profile will be reviewed before it appears in the directory."
          action={
            <Button nativeButton={false} render={<Link href="/doctor/dashboard/profile" />}>Set up profile</Button>
          }
        />
      </div>
    );
  }

  const todayStr = new Date().toDateString();
  const today = appointments.filter(
    (a: SerializedAppointment) => new Date(a.date).toDateString() === todayStr,
  );
  const upcoming = appointments.filter(
    (a: SerializedAppointment) =>
      new Date(a.date) > new Date() && new Date(a.date).toDateString() !== todayStr && a.status !== "CANCELLED",
  );
  const completed = appointments.filter((a: SerializedAppointment) => a.status === "COMPLETED");
  const uniquePatients = new Set(
    appointments.map((a: SerializedAppointment) =>
      typeof a.patientId === "string" ? a.patientId : a.patientId._id,
    ),
  );
  const earnings = completed.reduce((sum: number) => sum + (profile.consultationFee ?? 0), 0);

  const completedFields = PROFILE_FIELDS.filter((f) => {
    const val = profile[f as keyof typeof profile];
    return Array.isArray(val) ? val.length > 0 : Boolean(val);
  }).length;
  const completion = Math.round((completedFields / PROFILE_FIELDS.length) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">Dr. {user.name?.split(" ")[0]}</h1>
            <StatusBadge status={profile.verificationStatus} />
          </div>
          <p className="mt-1 text-muted-foreground">Here&apos;s what&apos;s happening today.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" nativeButton={false} render={<Link href="/doctor/appointments" />}>
            <CalendarDays className="size-4" />
            All Appointments
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/doctor/availability" />}>
            <Clock className="size-4" />
            Availability
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/doctor/dashboard/profile" />}>
            <Settings2 className="size-4" />
            Edit Profile
          </Button>
        </div>
      </div>

      {profile.verificationStatus === "PENDING" && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Your profile is pending admin verification. You&apos;ll appear in the public directory
          once approved.
        </div>
      )}
      {profile.verificationStatus === "REJECTED" && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          Your profile was not approved. Please update your details and it will be reviewed again.
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CalendarClock} label="Today's Appointments" value={today.length} />
        <StatCard icon={CalendarDays} label="Upcoming Appointments" value={upcoming.length} />
        <StatCard icon={Users} label="Total Patients" value={uniquePatients.size} />
        <StatCard
          icon={DollarSign}
          label="Consultation Earnings"
          value={`$${earnings}`}
          hint="Based on completed visits"
        />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="mb-4 text-lg font-semibold">Today&apos;s Appointments</h2>
            {today.length === 0 ? (
              <EmptyState icon={CalendarClock} title="No appointments today" />
            ) : (
              <div className="space-y-3">
                {today.map((a: SerializedAppointment) => (
                  <AppointmentListItem
                    key={a._id}
                    id={a._id}
                    doctorId={profile._id}
                    name={typeof a.patientId === "string" ? "Patient" : a.patientId.name}
                    date={a.date}
                    startTime={a.startTime}
                    endTime={a.endTime}
                    status={a.status}
                    reason={a.reason}
                    viewer="DOCTOR"
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-lg font-semibold">Upcoming Appointments</h2>
            {upcoming.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No upcoming appointments" />
            ) : (
              <div className="space-y-3">
                {upcoming.slice(0, 6).map((a: SerializedAppointment) => (
                  <AppointmentListItem
                    key={a._id}
                    id={a._id}
                    doctorId={profile._id}
                    name={typeof a.patientId === "string" ? "Patient" : a.patientId.name}
                    date={a.date}
                    startTime={a.startTime}
                    endTime={a.endTime}
                    status={a.status}
                    reason={a.reason}
                    viewer="DOCTOR"
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Profile Completion</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary" style={{ width: `${completion}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{completion}% complete</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Availability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Configure your weekly working hours, slot length, and holidays.
              </p>
              <Button
                variant="outline"
                className="w-full"
                nativeButton={false}
                render={<Link href="/doctor/availability" />}
              >
                <Clock className="size-4" />
                Manage Availability
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
