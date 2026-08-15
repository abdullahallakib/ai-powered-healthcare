import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/models/User";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET(req: Request) {
  try {
    await requireRole(ROLES.ADMIN);
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role");

    await connectDB();
    const filter: Record<string, unknown> = {};
    if (role) filter.role = role;
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();

    return ok(users);
  } catch (err) {
    return handleApiError(err);
  }
}
