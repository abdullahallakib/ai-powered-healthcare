import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Appointment } from "@/lib/models/Appointment";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { Review } from "@/lib/models/Review";
import "@/lib/models/User";
import "@/lib/models/Specialization";

const PAGE_SIZE = 10;

export async function getPatientAppointments(patientId: string) {
  await connectDB();
  const appointments = await Appointment.find({ patientId })
    .populate({
      path: "doctorId",
      populate: [
        { path: "userId", select: "name avatar" },
        { path: "specialization", select: "name" },
      ],
    })
    .sort({ date: -1, startTime: -1 })
    .lean();

  const completedIds = appointments.filter((a) => a.status === "COMPLETED").map((a) => a._id);
  const reviewedIds = completedIds.length
    ? new Set(
        (await Review.find({ appointmentId: { $in: completedIds } }).select("appointmentId").lean()).map((r) =>
          r.appointmentId.toString(),
        ),
      )
    : new Set<string>();

  const withReviewFlag = appointments.map((a) => ({
    ...a,
    hasReview: reviewedIds.has(a._id.toString()),
  }));

  return JSON.parse(JSON.stringify(withReviewFlag));
}

export async function getDoctorAppointments(userId: string) {
  await connectDB();
  const profile = await DoctorProfile.findOne({ userId }).lean();
  if (!profile) return { profile: null, appointments: [] };

  const appointments = await Appointment.find({ doctorId: profile._id })
    .populate("patientId", "name avatar phone")
    .sort({ date: -1, startTime: -1 })
    .lean();

  return {
    profile: JSON.parse(JSON.stringify(profile)),
    appointments: JSON.parse(JSON.stringify(appointments)),
  };
}

export type AppointmentTabFilter = "UPCOMING" | "COMPLETED" | "CANCELLED" | "TODAY";

function filterToQuery(filter: AppointmentTabFilter): Record<string, unknown> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  switch (filter) {
    case "TODAY":
      return { date: { $gte: todayStart, $lt: todayEnd }, status: { $ne: "CANCELLED" } };
    case "UPCOMING":
      return { status: { $in: ["PENDING", "CONFIRMED"] } };
    case "COMPLETED":
      return { status: { $in: ["COMPLETED", "NO_SHOW"] } };
    case "CANCELLED":
      return { status: "CANCELLED" };
    default:
      return {};
  }
}

export async function getPatientAppointmentsPaginated(
  patientId: string,
  filter: AppointmentTabFilter,
  page = 1,
) {
  await connectDB();

  const query = { patientId, ...filterToQuery(filter) };

  const [appointments, total] = await Promise.all([
    Appointment.find(query)
      .populate({
        path: "doctorId",
        populate: [
          { path: "userId", select: "name avatar" },
          { path: "specialization", select: "name" },
        ],
      })
      .sort({ date: -1, startTime: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Appointment.countDocuments(query),
  ]);

  const completedIds = appointments.filter((a) => a.status === "COMPLETED").map((a) => a._id);
  const reviewedIds = completedIds.length
    ? new Set(
        (await Review.find({ appointmentId: { $in: completedIds } }).select("appointmentId").lean()).map((r) =>
          r.appointmentId.toString(),
        ),
      )
    : new Set<string>();

  const withReviewFlag = appointments.map((a) => ({
    ...a,
    hasReview: reviewedIds.has(a._id.toString()),
  }));

  return {
    appointments: JSON.parse(JSON.stringify(withReviewFlag)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getDoctorAppointmentsPaginated(
  userId: string,
  filter: AppointmentTabFilter,
  page = 1,
) {
  await connectDB();
  const profile = await DoctorProfile.findOne({ userId }).lean();
  if (!profile) {
    return { profile: null, appointments: [], total: 0, page: 1, pages: 1 };
  }

  const query = { doctorId: profile._id, ...filterToQuery(filter) };

  const [appointments, total] = await Promise.all([
    Appointment.find(query)
      .populate("patientId", "name avatar phone")
      .sort({ date: -1, startTime: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Appointment.countDocuments(query),
  ]);

  return {
    profile: JSON.parse(JSON.stringify(profile)),
    appointments: JSON.parse(JSON.stringify(appointments)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}
