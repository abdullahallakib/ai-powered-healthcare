import { connectDB } from "@/lib/db/connect";
import { Specialization } from "@/lib/models/Specialization";
import { specializationSchema } from "@/lib/validations/specialization";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";
import { slugify } from "@/lib/utils-server";

export async function GET() {
  try {
    await connectDB();
    const specializations = await Specialization.find().sort({ name: 1 }).lean();
    return ok(specializations);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireRole(ROLES.ADMIN);
    const body = await req.json();
    const data = specializationSchema.parse(body);

    await connectDB();
    const specialization = await Specialization.create({
      name: data.name,
      slug: slugify(data.name),
      description: data.description || undefined,
      icon: data.icon || undefined,
    });

    return ok(specialization, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
