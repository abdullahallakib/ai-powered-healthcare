import type { Metadata } from "next";
import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/User";
import "@/lib/models/Specialization";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { DoctorVerifyActions } from "@/components/admin/doctor-verify-actions";
import { EmptyState } from "@/components/shared/empty-state";
import { Stethoscope } from "lucide-react";
export const dynamic = "force-dynamic";


export const metadata: Metadata = { title: "Admin — Doctors" };

type Row = {
  _id: string;
  userId: { name: string; email: string };
  specialization: { name: string };
  city: string;
  consultationFee: number;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
};

export default async function AdminDoctorsPage() {
  await connectDB();
  const doctors: Row[] = JSON.parse(
    JSON.stringify(
      await DoctorProfile.find()
        .populate("userId", "name email")
        .populate("specialization", "name")
        .sort({ createdAt: -1 })
        .lean(),
    ),
  );

  if (doctors.length === 0) {
    return <EmptyState icon={Stethoscope} title="No doctors have registered yet" />;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Specialization</TableHead>
            <TableHead>City</TableHead>
            <TableHead>Fee</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {doctors.map((d) => (
            <TableRow key={d._id}>
              <TableCell>
                <p className="font-medium">Dr. {d.userId?.name}</p>
                <p className="text-xs text-muted-foreground">{d.userId?.email}</p>
              </TableCell>
              <TableCell className="text-muted-foreground">{d.specialization?.name}</TableCell>
              <TableCell className="text-muted-foreground">{d.city}</TableCell>
              <TableCell className="text-muted-foreground">${d.consultationFee}</TableCell>
              <TableCell>
                <StatusBadge status={d.verificationStatus} />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end">
                  <DoctorVerifyActions id={d._id} status={d.verificationStatus} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
