import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { connectDB } from "@/lib/db/connect";
import { HealthDocument } from "@/lib/models";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { ROLES } from "@/lib/constants";
import {
  healthDocumentUploadSchema,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
} from "@/lib/validations/health-document";
import { extractPrescription, extractReport } from "@/lib/ai/document-extraction";

export async function GET(req: Request) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = 20;

    await connectDB();

    const [documents, total] = await Promise.all([
      HealthDocument.find({ patientId: user.id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      HealthDocument.countDocuments({ patientId: user.id }),
    ]);

    return ok({ documents, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(ROLES.PATIENT);

    if (!checkRateLimit(`ai:${user.id}`, 20, 60_000)) {
      return fail("You're sending requests too quickly. Please wait a moment and try again.", 429);
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const type = formData.get("type");

    if (!(file instanceof File)) {
      return fail("A file is required", 422);
    }

    const parsed = healthDocumentUploadSchema.safeParse({ type });
    if (!parsed.success) {
      return fail("Invalid document type", 422, parsed.error.flatten());
    }

    if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number])) {
      return fail(
        "Unsupported file type. Please upload a JPEG, PNG, WEBP image or a PDF.",
        422,
      );
    }

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      return fail("File is too large. Maximum size is 10MB.", 422);
    }

    // Upload directory is env-configured and resolved at request time, outside the app's
    // source tree — opt out of build-time tracing for this intentionally dynamic path.
    const uploadDir = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? "./uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const extension = path.extname(file.name) || (file.type === "application/pdf" ? ".pdf" : "");
    const filename = `${randomUUID()}${extension}`;
    const storedPath = path.join(uploadDir, filename);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(storedPath, buffer);

    await connectDB();

    const isImage = file.type.startsWith("image/");

    const document = await HealthDocument.create({
      patientId: user.id,
      type: parsed.data.type,
      originalFilename: file.name,
      storedPath,
      mimeType: file.type,
      sizeBytes: file.size,
      status: "PENDING",
      extraction: isImage
        ? undefined
        : {
            extractionNote:
              "PDF text extraction isn't performed automatically yet; the original file remains available for your own reference.",
          },
    });

    if (isImage) {
      const base64 = buffer.toString("base64");
      try {
        if (parsed.data.type === "PRESCRIPTION") {
          const extraction = await extractPrescription(base64, file.type);
          document.status = "PROCESSED";
          document.extraction = {
            medicines: extraction.medicines,
            extractionNote: extraction.extractionNote,
          };
        } else {
          const extraction = await extractReport(base64, file.type);
          document.status = "PROCESSED";
          document.extraction = {
            reportValues: extraction.reportValues,
            plainExplanation: extraction.plainExplanation,
            extractionNote: extraction.extractionNote,
          };
        }
      } catch (err) {
        console.error("Document extraction failed", err);
        document.status = "FAILED";
        document.extraction = {
          extractionNote: "Automatic extraction failed. The original file remains available for your own reference.",
        };
      }
      await document.save();
    }

    const result = document.toObject();
    delete (result as { storedPath?: string }).storedPath;

    return ok(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
