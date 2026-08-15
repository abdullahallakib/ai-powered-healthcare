import { promises as fs } from "node:fs";
import { connectDB } from "@/lib/db/connect";
import { HealthDocument } from "@/lib/models";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    await connectDB();

    const document = await HealthDocument.findById(id).lean();
    if (!document) return fail("Document not found", 404);
    if (document.patientId.toString() !== user.id) {
      return fail("You do not have permission to view this document", 403);
    }

    return ok(document);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    await connectDB();

    const document = await HealthDocument.findById(id).select("+storedPath");
    if (!document) return fail("Document not found", 404);
    if (document.patientId.toString() !== user.id) {
      return fail("You do not have permission to delete this document", 403);
    }

    try {
      await fs.unlink(document.storedPath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") throw err;
    }

    await HealthDocument.deleteOne({ _id: document._id });

    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
