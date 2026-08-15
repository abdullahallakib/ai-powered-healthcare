import { connectDB } from "@/lib/db/connect";
import { Notification } from "@/lib/models/Notification";
import { ok, handleApiError } from "@/lib/api/response";
import { requireUser } from "@/lib/api/auth-guard";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    await connectDB();

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = 20;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ userId: user.id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ userId: user.id }),
      Notification.countDocuments({ userId: user.id, read: false }),
    ]);

    return ok({
      notifications,
      unreadCount,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
