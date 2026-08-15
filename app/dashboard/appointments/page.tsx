import type { Metadata } from "next";
import { auth } from "@/auth";
import {
  getPatientAppointmentsPaginated,
  type AppointmentTabFilter,
} from "@/lib/data/appointments";
import { AppointmentListItem } from "@/components/dashboard/appointment-list-item";
import { AppointmentTabs } from "@/components/dashboard/appointment-tabs";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { CalendarX2 } from "lucide-react";
import type { SerializedAppointment, SerializedDoctor } from "@/lib/types";

export const metadata: Metadata = { title: "My Appointments" };

const TABS: { value: AppointmentTabFilter; label: string }[] = [
  { value: "UPCOMING", label: "Upcoming" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const emptyCopy: Record<AppointmentTabFilter, string> = {
  UPCOMING: "No upcoming appointments",
  COMPLETED: "No completed appointments yet",
  CANCELLED: "No cancelled appointments",
  TODAY: "No appointments today",
};

export default async function PatientAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const params = await searchParams;
  const session = await auth();
  const user = session!.user;

  const activeTab: AppointmentTabFilter = TABS.some((t) => t.value === params.tab)
    ? (params.tab as AppointmentTabFilter)
    : "UPCOMING";
  const page = params.page ? Number(params.page) : 1;

  const { appointments, total, pages } = await getPatientAppointmentsPaginated(
    user.id,
    activeTab,
    page,
  );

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
              {appointments.map((a: SerializedAppointment) => {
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

          <div className="mt-6">
            <Pagination page={page} pages={pages} />
          </div>
        </AppointmentTabs>
      </div>
    </div>
  );
}
