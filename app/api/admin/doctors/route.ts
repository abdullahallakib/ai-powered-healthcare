import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/User";
import "@/lib/models/Specialization";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET(req: Request) {
  try {
    await requireRole(ROLES.ADMIN);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    await connectDB();
    const filter: Record<string, unknown> = {};
    if (status) filter.verificationStatus = status;
    const doctors = await DoctorProfile.find(filter)
      .populate("userId", "name email avatar phone")
      .populate("specialization", "name")
      .sort({ createdAt: -1 })
      .lean();

    return ok(doctors);
  } catch (err) {
    return handleApiError(err);
  }
}
