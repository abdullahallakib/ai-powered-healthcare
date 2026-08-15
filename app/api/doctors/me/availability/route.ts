import { connectDB } from "@/lib/db/connect";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { availabilitySchema } from "@/lib/validations/availability";
import { ok, ApiError, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET() {
  try {
    const user = await requireRole(ROLES.DOCTOR);
    await connectDB();

    const profile = await DoctorProfile.findOne({ userId: user.id }).select(
      "weeklySchedule exceptions slotDurationMinutes maxAppointmentsPerDay",
    );
    if (!profile) throw new ApiError("Doctor profile not found. Set up your profile first.", 404);

    return ok({
      weeklySchedule: profile.weeklySchedule,
      exceptions: profile.exceptions,
      slotDurationMinutes: profile.slotDurationMinutes,
      maxAppointmentsPerDay: profile.maxAppointmentsPerDay,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireRole(ROLES.DOCTOR);
    const body = await req.json();
    const data = availabilitySchema.parse(body);

    await connectDB();

    const existing = await DoctorProfile.findOne({ userId: user.id }).select("_id");
    if (!existing) throw new ApiError("Doctor profile not found. Set up your profile first.", 404);

    const profile = await DoctorProfile.findOneAndUpdate(
      { userId: user.id },
      {
        weeklySchedule: data.weeklySchedule,
        exceptions: data.exceptions,
        slotDurationMinutes: data.slotDurationMinutes,
        maxAppointmentsPerDay: data.maxAppointmentsPerDay,
      },
      { new: true },
    ).select("weeklySchedule exceptions slotDurationMinutes maxAppointmentsPerDay");

    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}
