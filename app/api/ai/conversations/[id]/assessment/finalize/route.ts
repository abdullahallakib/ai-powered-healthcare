import { connectDB } from "@/lib/db/connect";
import { Conversation, Message, SymptomAssessment } from "@/lib/models";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { ROLES } from "@/lib/constants";
import { forceFinalize } from "@/lib/ai/symptom-engine";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    if (!checkRateLimit(`ai:${user.id}`, 20, 60_000)) {
      return fail("You're sending requests too quickly. Please wait a moment and try again.", 429);
    }

    await connectDB();

    const conversation = await Conversation.findById(id).select("patientId");
    if (!conversation) return fail("Conversation not found", 404);
    if (conversation.patientId.toString() !== user.id) {
      return fail("You do not have permission to modify this conversation", 403);
    }

    const assessment = await SymptomAssessment.findOne({
      conversationId: conversation._id,
      status: "IN_PROGRESS",
    });
    if (!assessment) return fail("No in-progress assessment to finalize", 404);

    const { assessment: finalized, reply } = await forceFinalize(assessment);

    await Message.create({
      conversationId: conversation._id,
      role: "assistant",
      content: reply,
    });
    await Conversation.findByIdAndUpdate(conversation._id, { lastMessageAt: new Date() });

    const populated = await finalized.populate("suggestedSpecialization", "name slug");

    return ok(populated);
  } catch (err) {
    return handleApiError(err);
  }
}
