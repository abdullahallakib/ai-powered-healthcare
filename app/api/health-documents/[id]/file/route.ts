import { promises as fs } from "node:fs";
import { connectDB } from "@/lib/db/connect";
import { HealthDocument } from "@/lib/models";
import { fail, handleApiError } from "@/lib/api/response";
import { requireUser } from "@/lib/api/auth-guard";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;

    await connectDB();

    const document = await HealthDocument.findById(id).select("+storedPath");
    // Use 404 for both "not found" and "not yours" so we don't leak existence
    // of other users' documents.
    if (!document || document.patientId.toString() !== user.id) {
      return fail("Document not found", 404);
    }

    let fileBuffer: Buffer;
    try {
      fileBuffer = await fs.readFile(document.storedPath);
    } catch {
      return fail("Document not found", 404);
    }

    const safeFilename = document.originalFilename.replace(/[^\w.\- ]/g, "_");

    return new Response(new Uint8Array(fileBuffer), {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Disposition": `inline; filename="${safeFilename}"`,
        "Content-Length": String(fileBuffer.length),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
