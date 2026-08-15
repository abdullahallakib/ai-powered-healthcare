import { connectDB } from "@/lib/db/connect";
import { Notification } from "@/lib/models/Notification";
import { ok, handleApiError } from "@/lib/api/response";
import { requireUser } from "@/lib/api/auth-guard";

export async function PATCH() {
  try {
    const user = await requireUser();
    await connectDB();

    await Notification.updateMany({ userId: user.id, read: false }, { read: true });

    return ok({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
