import { connectDB } from "@/lib/db/connect";
import { Notification } from "@/lib/models/Notification";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireUser } from "@/lib/api/auth-guard";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await connectDB();

    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId: user.id },
      { read: true },
      { new: true },
    );
    if (!notification) return fail("Notification not found", 404);

    return ok(notification);
  } catch (err) {
    return handleApiError(err);
  }
}
