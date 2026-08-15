import "server-only";
import { Review } from "@/lib/models/Review";
import { DoctorProfile } from "@/lib/models/DoctorProfile";
import { Types } from "mongoose";

/** Recomputes a doctor's aggregate rating/ratingCount from their Review documents. */
export async function recomputeDoctorRating(doctorId: string) {
  const [agg] = await Review.aggregate([
    { $match: { doctorId: new Types.ObjectId(doctorId) } },
    { $group: { _id: "$doctorId", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  await DoctorProfile.findByIdAndUpdate(doctorId, {
    rating: agg ? Math.round(agg.avgRating * 10) / 10 : 0,
    ratingCount: agg ? agg.count : 0,
  });
}
