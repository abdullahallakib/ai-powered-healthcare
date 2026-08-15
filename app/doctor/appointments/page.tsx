import type { Metadata } from "next";
import { auth } from "@/auth";
import {
  getDoctorAppointmentsPaginated,
  type AppointmentTabFilter,
} from "@/lib/data/appointments";
import { AppointmentListItem } from "@/components/dashboard/appointment-list-item";
import { AppointmentTabs } from "@/components/dashboard/appointment-tabs";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { CalendarX2, UserCog } from "lucide-react";
import type { SerializedAppointment } from "@/lib/types";

export const metadata: Metadata = { title: "My Appointments" };

const TABS: { value: AppointmentTabFilter; label: string }[] = [
  { value: "TODAY", label: "Today" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const emptyCopy: Record<AppointmentTabFilter, string> = {
  TODAY: "No appointments today",
  UPCOMING: "No upcoming appointments",
  COMPLETED: "No completed appointments yet",
  CANCELLED: "No cancelled appointments",
};

export default async function DoctorAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const params = await searchParams;
  const session = await auth();
  const user = session!.user;

  const activeTab: AppointmentTabFilter = TABS.some((t) => t.value === params.tab)
    ? (params.tab as AppointmentTabFilter)
    : "TODAY";
  const page = params.page ? Number(params.page) : 1;

  const { profile, appointments, total, pages } = await getDoctorAppointmentsPaginated(
    user.id,
    activeTab,
    page,
  );

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={UserCog}
          title="Complete your doctor profile"
          description="Set up your profile to start receiving appointments."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">My Appointments</h1>
        <p className="mt-1 text-muted-foreground">
          {total} appointment{total === 1 ? "" : "s"} in this view
        </p>
      </div>

      <div className="mt-8">
        <AppointmentTabs tabs={TABS} activeTab={activeTab}>
          {appointments.length === 0 ? (
            <EmptyState icon={CalendarX2} title={emptyCopy[activeTab]} />
          ) : (
            <div className="space-y-3">
              {appointments.map((a: SerializedAppointment) => (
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

          <div className="mt-6">
            <Pagination page={page} pages={pages} />
          </div>
        </AppointmentTabs>
      </div>
    </div>
  );
}
