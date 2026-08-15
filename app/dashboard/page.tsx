import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { getPatientAppointments } from "@/lib/data/appointments";
import { getPatientProfile } from "@/lib/data/patients";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppointmentListItem } from "@/components/dashboard/appointment-list-item";
import { EmptyState } from "@/components/shared/empty-state";
import { CalendarPlus, CalendarX2, FileText, User, Sparkles } from "lucide-react";
import type { SerializedAppointment, SerializedDoctor } from "@/lib/types";

export const metadata: Metadata = { title: "Patient Dashboard" };

export default async function PatientDashboard() {
  const session = await auth();
  const user = session!.user;

  const [appointments, profile] = await Promise.all([
    getPatientAppointments(user.id),
    getPatientProfile(user.id),
  ]);

  const now = new Date();
  const upcoming = appointments.filter(
    (a: SerializedAppointment) => new Date(a.date) >= now && a.status !== "CANCELLED",
  );
  const recent = appointments.filter(
    (a: SerializedAppointment) => new Date(a.date) < now || a.status === "CANCELLED",
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Welcome, {user.name?.split(" ")[0]}</h1>
          <p className="mt-1 text-muted-foreground">Here&apos;s an overview of your care.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/dashboard/appointments" />}
          >
            <CalendarX2 className="size-4" />
            My Appointments
          </Button>
          <Button nativeButton={false} render={<Link href="/doctors" />}>
            <CalendarPlus className="size-4" />
            Find Doctor
          </Button>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="mb-4 text-lg font-semibold">Upcoming Appointments</h2>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarPlus}
                title="No upcoming appointments"
                description="Book a consultation with a verified doctor to get started."
                action={
                  <Button nativeButton={false} render={<Link href="/doctors" />}>Find a Doctor</Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {upcoming.map((a: SerializedAppointment) => {
                  const doctor = a.doctorId as SerializedDoctor;
                  return (
                    <AppointmentListItem
                      key={a._id}
                      id={a._id}
                      doctorId={doctor._id}
                      name={`Dr. ${doctor.userId.name}`}
                      subtitle={doctor.specialization.name}
                      date={a.date}
                      startTime={a.startTime}
                      endTime={a.endTime}
                      status={a.status}
                      reason={a.reason}
                      viewer="PATIENT"
                      hasReview={a.hasReview}
                      paymentStatus={a.paymentStatus}
                      feeSnapshot={a.feeSnapshot}
                    />
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-lg font-semibold">Recent Appointments</h2>
            {recent.length === 0 ? (
              <EmptyState icon={CalendarX2} title="No past appointments yet" />
            ) : (
              <div className="space-y-3">
                {recent.slice(0, 5).map((a: SerializedAppointment) => {
                  const doctor = a.doctorId as SerializedDoctor;
                  return (
                    <AppointmentListItem
                      key={a._id}
                      id={a._id}
                      doctorId={doctor._id}
                      name={`Dr. ${doctor.userId.name}`}
                      subtitle={doctor.specialization.name}
                      date={a.date}
                      startTime={a.startTime}
                      endTime={a.endTime}
                      status={a.status}
                      reason={a.reason}
                      viewer="PATIENT"
                      hasReview={a.hasReview}
                      paymentStatus={a.paymentStatus}
                      feeSnapshot={a.feeSnapshot}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="size-4" /> Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="text-muted-foreground">Name:</span> {user.name}
              </p>
              <p>
                <span className="text-muted-foreground">Email:</span> {user.email}
              </p>
              <p>
                <span className="text-muted-foreground">Blood Group:</span>{" "}
                {profile?.bloodGroup ?? "Not set"}
              </p>
              <p>
                <span className="text-muted-foreground">Gender:</span>{" "}
                {profile?.gender ?? "Not set"}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2 w-full"
                nativeButton={false}
                render={<Link href="/dashboard/profile" />}
              >
                Edit Profile
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4" /> AI Health Assistant
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Describe your symptoms in Bangla or English and get safe guidance on which
                specialist to see.
              </p>
              <Button className="w-full" nativeButton={false} render={<Link href="/ai-assistant" />}>
                <Sparkles className="size-4" />
                Start a conversation
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-4" /> Health Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Upload prescriptions and reports to keep them organized and understand them
                in simple terms.
              </p>
              <Button
                variant="outline"
                className="w-full"
                nativeButton={false}
                render={<Link href="/health-documents" />}
              >
                <FileText className="size-4" />
                View Documents
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
