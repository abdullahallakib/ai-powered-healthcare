import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import "@/lib/models/User";
import "@/lib/models/DoctorProfile";
import "@/lib/models/Specialization";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET() {
  try {
    await requireRole(ROLES.ADMIN);
    await connectDB();

    const appointments = await Appointment.find()
      .populate("patientId", "name email")
      .populate({
        path: "doctorId",
        select: "slug userId specialization",
        populate: [
          { path: "userId", select: "name" },
          { path: "specialization", select: "name" },
        ],
      })
      .sort({ date: -1 })
      .limit(200)
      .lean();

    return ok(appointments);
  } catch (err) {
    return handleApiError(err);
  }
}
