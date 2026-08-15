import type { Metadata } from "next";
import { getAdminOverview } from "@/lib/data/admin";
import { StatCard } from "@/components/dashboard/stat-card";
import { Users, Stethoscope, ClipboardCheck, CalendarDays, Tags } from "lucide-react";
export const dynamic = "force-dynamic";


export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const stats = await getAdminOverview();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatCard icon={Users} label="Total Patients" value={stats.totalPatients} />
      <StatCard icon={Stethoscope} label="Total Doctors" value={stats.totalDoctors} />
      <StatCard
        icon={ClipboardCheck}
        label="Pending Verifications"
        value={stats.pendingDoctors}
        hint="Awaiting review"
      />
      <StatCard icon={CalendarDays} label="Total Appointments" value={stats.totalAppointments} />
      <StatCard icon={Tags} label="Specializations" value={stats.totalSpecializations} />
    </div>
  );
}
