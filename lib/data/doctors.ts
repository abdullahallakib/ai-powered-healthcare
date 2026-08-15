import "server-only";
import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/Specialization";
import "@/lib/models/User";

export type DoctorSearchParams = {
  q?: string;
  specialization?: string;
  city?: string;
  mode?: string;
  page?: number;
};

const PAGE_SIZE = 9;

export async function searchDoctors(params: DoctorSearchParams) {
  await connectDB();

  const filter: Record<string, unknown> = { verificationStatus: "VERIFIED" };
  if (params.specialization) filter.specialization = params.specialization;
  if (params.city) filter.city = new RegExp(`^${escapeRegex(params.city)}$`, "i");
  if (params.mode) filter.consultationMode = params.mode;

  let finalFilter = filter;
  if (params.q) {
    const { User } = await import("@/lib/models/User");
    const userIds = await User.find({ name: new RegExp(escapeRegex(params.q), "i") }).select(
      "_id",
    );
    finalFilter = {
      ...filter,
      $or: [
        { userId: { $in: userIds.map((u) => u._id) } },
        { clinicName: new RegExp(escapeRegex(params.q), "i") },
      ],
    };
  }

  const page = Math.max(1, params.page ?? 1);

  const [doctors, total] = await Promise.all([
    DoctorProfile.find(finalFilter)
      .populate("userId", "name avatar")
      .populate("specialization", "name slug icon")
      .sort({ rating: -1, createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    DoctorProfile.countDocuments(finalFilter),
  ]);

  return {
    doctors: JSON.parse(JSON.stringify(doctors)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getDoctorBySlug(slug: string) {
  await connectDB();
  const doctor = await DoctorProfile.findOne({ slug, verificationStatus: "VERIFIED" })
    .populate("userId", "name avatar phone")
    .populate("specialization", "name slug icon")
    .lean();

  return doctor ? JSON.parse(JSON.stringify(doctor)) : null;
}

export async function getCities() {
  await connectDB();
  const cities = await DoctorProfile.distinct("city", { verificationStatus: "VERIFIED" });
  return cities.sort();
}

function escapeRegex(input: string) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
