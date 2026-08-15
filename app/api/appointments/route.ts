import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import "@/lib/models/User";
import "@/lib/models/Specialization";
import { createAppointmentSchema } from "@/lib/validations/appointment";
import { generateSlotsForDate } from "@/lib/scheduling/generate-slots";
import { User } from "@/lib/models/User";
import { notifyAppointmentBooked } from "@/lib/notifications/appointment-events";
import { ok, fail, ApiError, handleApiError } from "@/lib/api/response";
import { requireRole, requireUser } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET() {
  try {
    const user = await requireUser();
    await connectDB();

    let query;
    if (user.role === ROLES.PATIENT) {
      query = Appointment.find({ patientId: user.id });
    } else if (user.role === ROLES.DOCTOR) {
      const profile = await DoctorProfile.findOne({ userId: user.id }).select("_id");
      if (!profile) return ok([]);
      query = Appointment.find({ doctorId: profile._id });
    } else {
      throw new ApiError("You do not have permission to view appointments here", 403);
    }

    const appointments = await query
      .populate({
        path: "doctorId",
        select: "slug consultationFee city userId specialization",
        populate: [
          { path: "userId", select: "name avatar" },
          { path: "specialization", select: "name" },
        ],
      })
      .populate("patientId", "name avatar phone")
      .sort({ date: -1, startTime: -1 })
      .lean();

    return ok(appointments);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const body = await req.json();
    const data = createAppointmentSchema.parse(body);

    await connectDB();

    const doctor = await DoctorProfile.findOne({
      _id: data.doctorId,
      verificationStatus: "VERIFIED",
    });
    if (!doctor) throw new ApiError("Doctor not found", 404);

    const appointmentDate = new Date(data.date);
    const dayStart = new Date(appointmentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const booked = await Appointment.find({
      doctorId: doctor._id,
      date: { $gte: dayStart, $lt: dayEnd },
      status: { $in: ["PENDING", "CONFIRMED"] },
    }).select("startTime");

    const slots = generateSlotsForDate(
      doctor,
      dayStart,
      booked.map((b) => b.startTime),
    );
    const slot = slots.find((s) => s.startTime === data.startTime);
    if (!slot || !slot.available) {
      return fail("This slot is no longer available. Please choose another time.", 409);
    }

    let consultationMode = doctor.consultationMode;
    if (doctor.consultationMode === "BOTH") {
      if (data.consultationMode && data.consultationMode !== "BOTH") {
        consultationMode = data.consultationMode;
      } else {
        consultationMode = "IN_PERSON";
      }
    } else if (data.consultationMode && data.consultationMode !== doctor.consultationMode) {
      return fail("This doctor does not offer the requested consultation mode", 422);
    }

    const appointment = await Appointment.create({
      patientId: user.id,
      doctorId: doctor._id,
      date: dayStart,
      startTime: slot.startTime,
      endTime: slot.endTime,
      reason: data.reason,
      status: "PENDING",
      consultationMode,
      feeSnapshot: doctor.consultationFee,
    });

    const [patientUser, doctorUser] = await Promise.all([
      User.findById(user.id).select("email phone").lean(),
      User.findById(doctor.userId).select("email phone").lean(),
    ]);
    if (patientUser && doctorUser) {
      await notifyAppointmentBooked(appointment, patientUser, doctorUser);
    }

    return ok(appointment, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
