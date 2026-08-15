import "server-only";
import { connectDB } from "@/lib/db/connect";
import { HealthDocument } from "@/lib/models";
import type { SerializedHealthDocument } from "@/lib/types";

export async function getPatientHealthDocuments(
  patientId: string,
): Promise<SerializedHealthDocument[]> {
  await connectDB();
  const documents = await HealthDocument.find({ patientId }).sort({ createdAt: -1 }).lean();
  return JSON.parse(JSON.stringify(documents));
}

export async function getHealthDocumentById(
  id: string,
  patientId: string,
): Promise<SerializedHealthDocument | null> {
  await connectDB();
  const document = await HealthDocument.findById(id).lean();
  if (!document) return null;
  if (document.patientId.toString() !== patientId) return null;
  return JSON.parse(JSON.stringify(document));
}
