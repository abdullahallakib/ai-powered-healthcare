import type { Metadata } from "next";
import { connectDB } from "@/lib/db/connect";
import { auth } from "@/auth";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AvailabilityForm } from "@/components/dashboard/availability-form";
import { EmptyState } from "@/components/shared/empty-state";
import { UserCog } from "lucide-react";
import type { SerializedAvailability } from "@/lib/types";

export const metadata: Metadata = { title: "Manage Availability" };

export default async function DoctorAvailabilityPage() {
  const session = await auth();
  await connectDB();
  const profile = await DoctorProfile.findOne({ userId: session!.user.id })
    .select("weeklySchedule exceptions slotDurationMinutes maxAppointmentsPerDay")
    .lean();

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={UserCog}
          title="Set up your profile first"
          description="You need to complete your doctor profile before configuring your availability."
        />
      </div>
    );
  }

  const availability: SerializedAvailability = JSON.parse(
    JSON.stringify({
      weeklySchedule: profile.weeklySchedule ?? [],
      exceptions: profile.exceptions ?? [],
      slotDurationMinutes: profile.slotDurationMinutes ?? 20,
      maxAppointmentsPerDay: profile.maxAppointmentsPerDay,
    }),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle>Manage availability</CardTitle>
          <CardDescription>
            Set your weekly working hours, slot length, and any one-off holidays or extra
            availability. Patients will only be able to book within these windows.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AvailabilityForm availability={availability} />
        </CardContent>
      </Card>
    </div>
  );
}
