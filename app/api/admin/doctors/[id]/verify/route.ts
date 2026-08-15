import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { User } from "@/lib/models/User";
import { doctorVerificationSchema } from "@/lib/validations/doctor";
import { notifyDoctorVerificationResult } from "@/lib/notifications/appointment-events";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole(ROLES.ADMIN);
    const { id } = await params;
    const body = await req.json();
    const data = doctorVerificationSchema.parse(body);

    await connectDB();
    const doctor = await DoctorProfile.findByIdAndUpdate(
      id,
      { verificationStatus: data.verificationStatus },
      { new: true },
    );
    if (!doctor) return fail("Doctor not found", 404);

    if (data.verificationStatus === "VERIFIED" || data.verificationStatus === "REJECTED") {
      const doctorUser = await User.findById(doctor.userId).select("email phone").lean();
      if (doctorUser) {
        await notifyDoctorVerificationResult(doctorUser, data.verificationStatus);
      }
    }

    return ok(doctor);
  } catch (err) {
    return handleApiError(err);
  }
}
