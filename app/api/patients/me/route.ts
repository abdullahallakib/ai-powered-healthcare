import { connectDB } from "@/lib/db/connect";
import { PatientProfile } from "@/lib/models/PatientProfile";
import { patientProfileSchema } from "@/lib/validations/patient";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET() {
  try {
    const user = await requireRole(ROLES.PATIENT);
    await connectDB();
    const profile = await PatientProfile.findOne({ userId: user.id });
    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const body = await req.json();
    const data = patientProfileSchema.parse(body);

    await connectDB();

    const payload: Record<string, unknown> = {
      userId: user.id,
      gender: data.gender,
      bloodGroup: data.bloodGroup,
      emergencyContact: data.emergencyContact,
    };
    if (data.dateOfBirth) payload.dateOfBirth = new Date(data.dateOfBirth);

    const profile = await PatientProfile.findOneAndUpdate({ userId: user.id }, payload, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    });

    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}
