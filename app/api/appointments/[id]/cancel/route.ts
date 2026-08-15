import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { User } from "@/lib/models/User";
import { cancelAppointmentSchema } from "@/lib/validations/appointment";
import { notifyAppointmentCancelled } from "@/lib/notifications/appointment-events";
import { PaymentService } from "@/lib/payments/service";
import { ok, fail, ApiError, handleApiError } from "@/lib/api/response";
import { requireUser } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();
    const data = cancelAppointmentSchema.parse(body);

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
      return fail(`Cannot cancel a ${appointment.status.toLowerCase()} appointment`, 422);
    }

    appointment.status = "CANCELLED";
    appointment.cancellation = {
      reason: data.reason,
      cancelledBy: new Types.ObjectId(user.id),
      cancelledAt: new Date(),
    };

    if (appointment.paymentStatus === "PAID") {
      const refund = await PaymentService.refundAppointment(appointment._id.toString());
      appointment.paymentStatus = refund.status;
    }

    await appointment.save();

    const doctorProfile = await DoctorProfile.findById(appointment.doctorId).select("userId");
    if (doctorProfile) {
      const [patientUser, doctorUser] = await Promise.all([
        User.findById(appointment.patientId).select("email phone").lean(),
        User.findById(doctorProfile.userId).select("email phone").lean(),
      ]);
      if (patientUser && doctorUser) {
        await notifyAppointmentCancelled(appointment, patientUser, doctorUser, data.reason);
      }
    }

    return ok(appointment);
  } catch (err) {
    return handleApiError(err);
  }
}
