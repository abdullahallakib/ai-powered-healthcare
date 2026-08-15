import { z } from "zod";
import { DOCUMENT_TYPES } from "@/lib/constants";

export const healthDocumentUploadSchema = z.object({
  type: z.enum(DOCUMENT_TYPES),
});

export type HealthDocumentUploadInput = z.infer<typeof healthDocumentUploadSchema>;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
