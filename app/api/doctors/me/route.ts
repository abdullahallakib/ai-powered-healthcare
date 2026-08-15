import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/Specialization";
import { doctorProfileSchema } from "@/lib/validations/doctor";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";
import { slugify } from "@/lib/utils-server";

export async function GET() {
  try {
    const user = await requireRole(ROLES.DOCTOR);
    await connectDB();

    const profile = await DoctorProfile.findOne({ userId: user.id }).populate(
      "specialization",
      "name slug icon",
    );

    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireRole(ROLES.DOCTOR);
    const body = await req.json();
    const data = doctorProfileSchema.parse(body);

    await connectDB();

    const existing = await DoctorProfile.findOne({ userId: user.id });

    let slug = existing?.slug;
    if (!slug) {
      const base = slugify(user.name);
      let candidate = base;
      let i = 1;
      while (await DoctorProfile.exists({ slug: candidate })) {
        candidate = `${base}-${i++}`;
      }
      slug = candidate;
    }

    const payload = {
      userId: user.id,
      slug,
      specialization: data.specialization,
      qualifications: data.qualifications,
      experience: data.experience,
      bio: data.bio || undefined,
      consultationFee: data.consultationFee,
      clinicName: data.clinicName || undefined,
      clinicAddress: data.clinicAddress || undefined,
      city: data.city,
      consultationMode: data.consultationMode,
      ...(existing ? {} : { verificationStatus: "PENDING" }),
    };

    const profile = await DoctorProfile.findOneAndUpdate({ userId: user.id }, payload, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    });

    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}
