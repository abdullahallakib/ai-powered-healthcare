import { connectDB } from "@/lib/db/connect";
import { Specialization } from "@/lib/models/Specialization";
import { specializationSchema } from "@/lib/validations/specialization";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";
import { slugify } from "@/lib/utils-server";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole(ROLES.ADMIN);
    const { id } = await params;
    const body = await req.json();
    const data = specializationSchema.partial().parse(body);

    await connectDB();
    const update: Record<string, unknown> = { ...data };
    if (data.name) update.slug = slugify(data.name);

    const specialization = await Specialization.findByIdAndUpdate(id, update, { new: true });
    if (!specialization) return fail("Specialization not found", 404);

    return ok(specialization);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole(ROLES.ADMIN);
    const { id } = await params;

    await connectDB();
    const deleted = await Specialization.findByIdAndDelete(id);
    if (!deleted) return fail("Specialization not found", 404);

    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
