import { auth } from "@/auth";
import { ApiError } from "@/lib/api/response";
import type { Role } from "@/lib/constants";

export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    throw new ApiError("Authentication required", 401);
  }
  return session.user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new ApiError("You do not have permission to perform this action", 403);
  }
  return user;
}
