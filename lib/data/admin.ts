import "server-only";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/models/User";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { Appointment } from "@/lib/models/Appointment";
import { Specialization } from "@/lib/models/Specialization";
import { ROLES } from "@/lib/constants";

export async function getAdminOverview() {
  await connectDB();

  const [totalPatients, totalDoctors, pendingDoctors, totalAppointments, totalSpecializations] =
    await Promise.all([
      User.countDocuments({ role: ROLES.PATIENT }),
      DoctorProfile.countDocuments(),
      DoctorProfile.countDocuments({ verificationStatus: "PENDING" }),
      Appointment.countDocuments(),
      Specialization.countDocuments(),
    ]);

  return { totalPatients, totalDoctors, pendingDoctors, totalAppointments, totalSpecializations };
}
