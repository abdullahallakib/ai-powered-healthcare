import "server-only";
import { connectDB } from "@/lib/db/connect";
import { PatientProfile } from "@/lib/models/PatientProfile";

export async function getPatientProfile(userId: string) {
  await connectDB();
  const profile = await PatientProfile.findOne({ userId }).lean();
  return profile ? JSON.parse(JSON.stringify(profile)) : null;
}
