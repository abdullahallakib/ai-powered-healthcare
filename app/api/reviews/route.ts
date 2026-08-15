import { connectDB } from "@/lib/db/connect";
import { Review } from "@/lib/models/Review";
import { Appointment } from "@/lib/models/Appointment";
import "@/lib/models/User";
import { createReviewSchema } from "@/lib/validations/review";
import { recomputeDoctorRating } from "@/lib/reviews/recompute-rating";
import { ok, fail, ApiError, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const doctorId = searchParams.get("doctorId");
    if (!doctorId) return fail("doctorId is required", 422);

    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = 10;

    const [reviews, total] = await Promise.all([
      Review.find({ doctorId })
        .populate("patientId", "name avatar")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments({ doctorId }),
    ]);

    return ok({ reviews, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const body = await req.json();
    const data = createReviewSchema.parse(body);

    await connectDB();

    const appointment = await Appointment.findById(data.appointmentId);
    if (!appointment) throw new ApiError("Appointment not found", 404);
    if (appointment.patientId.toString() !== user.id) {
      throw new ApiError("You do not have permission to review this appointment", 403);
    }
    if (appointment.status !== "COMPLETED") {
      return fail("Only completed appointments can be reviewed", 422);
    }

    const review = await Review.create({
      appointmentId: appointment._id,
      patientId: user.id,
      doctorId: appointment.doctorId,
      rating: data.rating,
      comment: data.comment || undefined,
    });

    await recomputeDoctorRating(appointment.doctorId.toString());

    return ok(review, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
