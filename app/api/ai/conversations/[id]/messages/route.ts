import { connectDB } from "@/lib/db/connect";
import { Conversation, Message, SymptomAssessment } from "@/lib/models";
import { ok, fail, handleApiError } from "@/lib/api/response";
import { requireRole } from "@/lib/api/auth-guard";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { ROLES } from "@/lib/constants";
import { createMessageSchema } from "@/lib/validations/ai";
import { detectEmergency, EMERGENCY_RESPONSE_MESSAGE } from "@/lib/ai/emergency-detection";
import { buildSystemPrompt } from "@/lib/ai/system-prompts";
import { advanceSymptomEngine, looksSymptomRelated } from "@/lib/ai/symptom-engine";
import { getGroqClient, AI_MODEL } from "@/lib/ai/client";

async function getOwnedConversation(id: string, patientId: string) {
  const conversation = await Conversation.findById(id);
  if (!conversation) return null;
  if (conversation.patientId.toString() !== patientId) return "forbidden" as const;
  return conversation;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    await connectDB();

    const conversation = await getOwnedConversation(id, user.id);
    if (!conversation) return fail("Conversation not found", 404);
    if (conversation === "forbidden") return fail("You do not have permission to view this conversation", 403);

    const messages = await Message.find({ conversationId: conversation._id })
      .select("role content createdAt")
      .sort({ createdAt: 1 })
      .lean();

    return ok(messages);
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * Core chat endpoint. Streaming protocol: the assistant's plain text is
 * streamed back as a `text/plain` chunked response (no sentinel markers).
 * After the stream completes, the client should GET
 * /api/ai/conversations/[id]/assessment to check whether this turn caused a
 * symptom assessment to finalize (simplest robust approach — avoids fragile
 * inline sentinels mixed into the streamed text).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(ROLES.PATIENT);
    const { id } = await params;

    if (!checkRateLimit(`ai:${user.id}`, 20, 60_000)) {
      return fail("You're sending requests too quickly. Please wait a moment and try again.", 429);
    }

    const body = await req.json();
    const data = createMessageSchema.parse(body);

    await connectDB();

    const conversation = await getOwnedConversation(id, user.id);
    if (!conversation) return fail("Conversation not found", 404);
    if (conversation === "forbidden") return fail("You do not have permission to post in this conversation", 403);

    await Message.create({
      conversationId: conversation._id,
      role: "user",
      content: data.content,
    });

    // --- Emergency short-circuit: fast path, no LLM call ---
    if (detectEmergency(data.content)) {
      await Message.create({
        conversationId: conversation._id,
        role: "assistant",
        content: EMERGENCY_RESPONSE_MESSAGE,
      });
      conversation.lastMessageAt = new Date();
      await conversation.save();

      await SymptomAssessment.updateMany(
        { conversationId: conversation._id, status: "IN_PROGRESS" },
        { $set: { emergencyFlag: true } },
      );

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(EMERGENCY_RESPONSE_MESSAGE));
          controller.close();
        },
      });
      return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    // --- Symptom intake flow ---
    const openAssessment = await SymptomAssessment.findOne({
      conversationId: conversation._id,
      status: "IN_PROGRESS",
    });

    if (openAssessment || looksSymptomRelated(data.content)) {
      const { reply } = await advanceSymptomEngine({
        conversationId: conversation._id.toString(),
        patientId: user.id,
        userMessage: data.content,
        existing: openAssessment,
      });

      await Message.create({
        conversationId: conversation._id,
        role: "assistant",
        content: reply,
      });
      conversation.lastMessageAt = new Date();
      await conversation.save();

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(reply));
          controller.close();
        },
      });
      return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    // --- Normal conversational reply, streamed from the model ---
    const recentMessages = await Message.find({ conversationId: conversation._id })
      .select("role content")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    recentMessages.reverse();

    const client = getGroqClient();
    const modelStream = await client.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 2048,
      stream: true,
      messages: [
        { role: "system" as const, content: buildSystemPrompt() },
        ...recentMessages.map((m) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: m.content,
        })),
      ],
    });

    let fullText = "";
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of modelStream) {
            const delta = chunk.choices[0]?.delta?.content;
            if (delta) {
              fullText += delta;
              controller.enqueue(encoder.encode(delta));
            }
          }
        } catch (err) {
          console.error("AI stream error", err);
          if (!fullText) {
            controller.enqueue(
              encoder.encode(
                "Sorry, I ran into a problem generating a response. Please try again.",
              ),
            );
          }
        } finally {
          controller.close();
          if (fullText) {
            await Message.create({
              conversationId: conversation._id,
              role: "assistant",
              content: fullText.slice(0, 8000),
            });
            conversation.lastMessageAt = new Date();
            await conversation.save();
          }
        }
      },
    });

    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch (err) {
    return handleApiError(err);
  }
}
