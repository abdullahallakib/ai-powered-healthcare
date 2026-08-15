import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Specialization } from "@/lib/models/Specialization";

export async function getSpecializations() {
  await connectDB();
  const specializations = await Specialization.find().sort({ name: 1 }).lean();
  return JSON.parse(JSON.stringify(specializations));
}
