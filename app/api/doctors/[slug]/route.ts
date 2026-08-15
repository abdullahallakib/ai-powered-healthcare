import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/Specialization";
import "@/lib/models/User";
import { ok, fail, handleApiError } from "@/lib/api/response";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    await connectDB();

    const doctor = await DoctorProfile.findOne({ slug, verificationStatus: "VERIFIED" })
      .populate("userId", "name avatar phone")
      .populate("specialization", "name slug icon")
      .lean();

    if (!doctor) return fail("Doctor not found", 404);

    return ok(doctor);
  } catch (err) {
    return handleApiError(err);
  }
}
