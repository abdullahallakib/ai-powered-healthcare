import { connectDB } from "@/lib/db/connect";
import { Conversation } from "@/lib/models";
import { ok, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { fail } from "@/lib/api/response";
import { ROLES } from "@/lib/constants";
import { createConversationSchema } from "@/lib/validations/ai";

export async function GET(req: Request) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = 20;

    await connectDB();

    const [conversations, total] = await Promise.all([
      Conversation.find({ patientId: user.id })
        .select("title lastMessageAt createdAt")
        .sort({ lastMessageAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Conversation.countDocuments({ patientId: user.id }),
    ]);

    return ok({ conversations, total, page, pages: Math.ceil(total / limit) });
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

    const body = await req.json().catch(() => ({}));
    const data = createConversationSchema.parse(body);

    await connectDB();

    const conversation = await Conversation.create({
      patientId: user.id,
      title: data.title || "New conversation",
      lastMessageAt: new Date(),
    });

    return ok(conversation, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
