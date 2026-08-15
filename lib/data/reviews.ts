import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Review } from "@/lib/models/Review";
import "@/lib/models/User";

const PAGE_SIZE = 10;

export async function getDoctorReviews(doctorId: string, page = 1) {
  await connectDB();

  const [reviews, total] = await Promise.all([
    Review.find({ doctorId })
      .populate("patientId", "name avatar")
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Review.countDocuments({ doctorId }),
  ]);

  return {
    reviews: JSON.parse(JSON.stringify(reviews)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}
