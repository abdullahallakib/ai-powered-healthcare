import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import { PaymentService } from "@/lib/payments/service";
import { ok, fail, ApiError, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    await connectDB();

    const appointment = await Appointment.findById(id);
    if (!appointment) return fail("Appointment not found", 404);
    if (appointment.patientId.toString() !== user.id) {
      throw new ApiError("You do not have permission to pay for this appointment", 403);
    }
    if (appointment.status === "CANCELLED") {
      return fail("Cannot pay for a cancelled appointment", 422);
    }
    if (appointment.paymentStatus === "PAID") {
      return fail("This appointment has already been paid for", 422);
    }

    const result = await PaymentService.payForAppointment(
      appointment._id.toString(),
      appointment.feeSnapshot,
    );

    appointment.paymentStatus = result.status;
    await appointment.save();

    return ok(appointment);
  } catch (err) {
    return handleApiError(err);
  }
}
