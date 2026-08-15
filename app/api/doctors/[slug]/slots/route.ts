import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { generateSlotsForDate } from "@/lib/scheduling/generate-slots";
import { ok, fail, handleApiError } from "@/lib/api/response";

// NOTE: despite the [slug] param name (inherited from the route's original design), this
// handler is looked up by the doctor's DoctorProfile _id, not the public slug — matching
// how components/doctors/book-appointment.tsx and the appointment booking flow call it.
//
// Response shape: { slots: { startTime: string; endTime: string; available: boolean }[]; bookedTimes: string[] }
// - `slots` is the full generated schedule for the requested date, derived from the doctor's
//   weeklySchedule/exceptions/slotDurationMinutes (see lib/scheduling/generate-slots.ts).
// - `bookedTimes` is kept for backward compatibility with any other consumers of the old shape.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug: doctorId } = await params;
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    if (!date || Number.isNaN(Date.parse(date))) {
      return fail("A valid date query parameter is required", 422);
    }

    await connectDB();

    const doctor = await DoctorProfile.findOne({
      _id: doctorId,
      verificationStatus: "VERIFIED",
    }).select("weeklySchedule exceptions slotDurationMinutes");
    if (!doctor) return fail("Doctor not found", 404);

    const requestedDate = new Date(date);
    const dayStart = new Date(requestedDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const booked = await Appointment.find({
      doctorId: doctor._id,
      date: { $gte: dayStart, $lt: dayEnd },
      status: { $in: ["PENDING", "CONFIRMED"] },
    }).select("startTime");

    const bookedTimes = booked.map((b) => b.startTime);
    const slots = generateSlotsForDate(doctor, dayStart, bookedTimes);

    return ok({ slots, bookedTimes });
  } catch (err) {
    return handleApiError(err);
  }
}
