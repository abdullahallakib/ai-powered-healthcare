import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/Specialization";
import "@/lib/models/User";
import { ok, handleApiError } from "@/lib/api/response";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const specialization = searchParams.get("specialization");
    const city = searchParams.get("city");
    const mode = searchParams.get("mode");
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") ?? 12)));

    await connectDB();

    const filter: Record<string, unknown> = { verificationStatus: "VERIFIED" };
    if (specialization) filter.specialization = specialization;
    if (city) filter.city = new RegExp(`^${city}$`, "i");
    if (mode) filter.consultationMode = mode;

    let doctorFilter = filter;
    if (q) {
      const userIds = await (await import("@/lib/models/User")).User.find({
        name: new RegExp(q, "i"),
      }).select("_id");
      doctorFilter = {
        ...filter,
        $or: [{ userId: { $in: userIds.map((u) => u._id) } }, { clinicName: new RegExp(q, "i") }],
      };
    }

    const [doctors, total] = await Promise.all([
      DoctorProfile.find(doctorFilter)
        .populate("userId", "name avatar")
        .populate("specialization", "name slug icon")
        .sort({ rating: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      DoctorProfile.countDocuments(doctorFilter),
    ]);

    return ok({ doctors, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}
