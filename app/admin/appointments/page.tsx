import type { Metadata } from "next";
import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import "@/lib/models/User";
import "@/lib/models/DoctorProfile";
import "@/lib/models/Specialization";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { CalendarDays } from "lucide-react";
export const dynamic = "force-dynamic";


export const metadata: Metadata = { title: "Admin — Appointments" };

type Row = {
  _id: string;
  patientId: { name: string } | null;
  doctorId: { userId: { name: string }; specialization: { name: string } } | null;
  date: string;
  startTime: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
};

export default async function AdminAppointmentsPage() {
  await connectDB();
  const appointments: Row[] = JSON.parse(
    JSON.stringify(
      await Appointment.find()
        .populate("patientId", "name")
        .populate({
          path: "doctorId",
          select: "userId specialization",
          populate: [
            { path: "userId", select: "name" },
            { path: "specialization", select: "name" },
          ],
        })
        .sort({ date: -1 })
        .limit(200)
        .lean(),
    ),
  );

  if (appointments.length === 0) {
    return <EmptyState icon={CalendarDays} title="No appointments yet" />;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Patient</TableHead>
            <TableHead>Doctor</TableHead>
            <TableHead>Specialization</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {appointments.map((a) => (
            <TableRow key={a._id}>
              <TableCell className="font-medium">{a.patientId?.name ?? "—"}</TableCell>
              <TableCell>Dr. {a.doctorId?.userId?.name ?? "—"}</TableCell>
              <TableCell className="text-muted-foreground">
                {a.doctorId?.specialization?.name ?? "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(a.date).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-muted-foreground">{a.startTime}</TableCell>
              <TableCell>
                <StatusBadge status={a.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
