import { connectDB } from "@/lib/db/connect";
import { Conversation, SymptomAssessment } from "@/lib/models";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { ROLES } from "@/lib/constants";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    await connectDB();

    const conversation = await Conversation.findById(id).select("patientId");
    if (!conversation) return fail("Conversation not found", 404);
    if (conversation.patientId.toString() !== user.id) {
      return fail("You do not have permission to view this conversation", 403);
    }

    const assessment = await SymptomAssessment.findOne({ conversationId: conversation._id })
      .sort({ createdAt: -1 })
      .populate("suggestedSpecialization", "name slug")
      .lean();

    return ok(assessment ?? null);
  } catch (err) {
    return handleApiError(err);
  }
}
