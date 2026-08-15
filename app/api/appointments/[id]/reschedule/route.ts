import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { User } from "@/lib/models/User";
import { rescheduleAppointmentSchema } from "@/lib/validations/appointment";
import { generateSlotsForDate } from "@/lib/scheduling/generate-slots";
import { notifyAppointmentRescheduled } from "@/lib/notifications/appointment-events";
import { ok, fail, ApiError, handleApiError } from "@/lib/api/response";
import { requireUser } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();
    const data = rescheduleAppointmentSchema.parse(body);

    await connectDB();

    const appointment = await Appointment.findById(id);
    if (!appointment) return fail("Appointment not found", 404);

    if (user.role === ROLES.PATIENT) {
      if (appointment.patientId.toString() !== user.id) {
        throw new ApiError("You do not have permission to modify this appointment", 403);
      }
    } else if (user.role === ROLES.DOCTOR) {
      const profile = await DoctorProfile.findOne({ userId: user.id }).select("_id");
      if (!profile || appointment.doctorId.toString() !== profile._id.toString()) {
        throw new ApiError("You do not have permission to modify this appointment", 403);
      }
    } else if (user.role !== ROLES.ADMIN) {
      throw new ApiError("You do not have permission to modify this appointment", 403);
    }

    if (appointment.status === "CANCELLED" || appointment.status === "COMPLETED") {
      return fail(`Cannot reschedule a ${appointment.status.toLowerCase()} appointment`, 422);
    }

    const doctor = await DoctorProfile.findById(appointment.doctorId);
    if (!doctor) throw new ApiError("Doctor not found", 404);

    const newDate = new Date(data.date);
    const dayStart = new Date(newDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    // Treat every other active appointment on that date as booked, excluding this
    // appointment's own current slot (we're moving it, not double-booking it).
    const booked = await Appointment.find({
      doctorId: doctor._id,
      date: { $gte: dayStart, $lt: dayEnd },
      status: { $in: ["PENDING", "CONFIRMED"] },
      _id: { $ne: appointment._id },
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

    appointment.rescheduleHistory.push({
      fromDate: appointment.date,
      fromStartTime: appointment.startTime,
      toDate: dayStart,
      toStartTime: slot.startTime,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(user.id),
    });

    appointment.date = dayStart;
    appointment.startTime = slot.startTime;
    appointment.endTime = slot.endTime;
    if (appointment.status === "CONFIRMED") {
      appointment.status = "PENDING";
    }

    await appointment.save();

    const [patientUser, doctorUser] = await Promise.all([
      User.findById(appointment.patientId).select("email phone").lean(),
      User.findById(doctor.userId).select("email phone").lean(),
    ]);
    if (patientUser && doctorUser) {
      await notifyAppointmentRescheduled(appointment, patientUser, doctorUser);
    }

    return ok(appointment);
  } catch (err) {
    return handleApiError(err);
  }
}
