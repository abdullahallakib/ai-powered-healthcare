import { connectDB } from "@/lib/db/connect";
import { Conversation, Message, SymptomAssessment } from "@/lib/models";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    await connectDB();

    const conversation = await Conversation.findById(id);
    if (!conversation) return fail("Conversation not found", 404);
    if (conversation.patientId.toString() !== user.id) {
      return fail("You do not have permission to delete this conversation", 403);
    }

    await Promise.all([
      Message.deleteMany({ conversationId: conversation._id }),
      SymptomAssessment.deleteMany({ conversationId: conversation._id }),
      Conversation.deleteOne({ _id: conversation._id }),
    ]);

    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
