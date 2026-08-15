import "server-only";
import { getGroqClient, AI_MODEL } from "@/lib/ai/client";
import { SymptomAssessment, Specialization, type ISymptomAssessment } from "@/lib/models";
import { Types } from "mongoose";

const MAX_QUESTIONS = 5;

type EngineResult = {
  assessment: ISymptomAssessment;
  /** Assistant-facing reply text to send back for this turn (a follow-up question, or acknowledgement). */
  reply: string;
  finalized: boolean;
};

/**
 * Heuristic: does this message plausibly describe a symptom / health concern?
 * Used only to decide whether to START an assessment on a fresh message —
 * once an assessment is IN_PROGRESS we always route subsequent messages
 * through the engine.
 */
const SYMPTOM_HINT = /(pain|ache|hurts?|fever|cough|cold|vomit|nause|dizzy|rash|swell|tired|fatigue|headache|sore|burn|itch|bleed|diarrhea|constipat|breath|symptom|feel(ing)? (sick|unwell|bad)|ব্যথা|জ্বর|কাশি|সর্দি|বমি|মাথা\s*ব্যথা|পেট|ক্লান্ত|চুলকানি|ফুলে)/i;

export function looksSymptomRelated(text: string): boolean {
  return SYMPTOM_HINT.test(text);
}

async function callJudgeModel(prompt: string): Promise<Record<string, unknown> | null> {
  try {
    const client = getGroqClient();
    const response = await client.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });
    const text = response.choices[0]?.message?.content;
    if (!text) return null;
    return extractJson(text);
  } catch (err) {
    console.error("symptom-engine judge model call failed", err);
    return null;
  }
}

/** Defensively pull the first {...} JSON block out of a possibly prose-wrapped model response. */
function extractJson(text: string): Record<string, unknown> | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

/**
 * Advance (or start) the capped symptom-intake flow for a conversation.
 * Called by the chat route when there's an open assessment, or the latest
 * message looks symptom-related and there is none yet.
 */
export async function advanceSymptomEngine(params: {
  conversationId: string;
  patientId: string;
  userMessage: string;
  existing: ISymptomAssessment | null;
}): Promise<EngineResult> {
  const { conversationId, patientId, userMessage, existing } = params;

  let assessment = existing;

  if (!assessment) {
    assessment = await SymptomAssessment.create({
      patientId: new Types.ObjectId(patientId),
      conversationId: new Types.ObjectId(conversationId),
      chiefComplaint: userMessage.slice(0, 500),
      symptoms: [],
      associatedSymptoms: [],
      answers: [],
      questionCount: 0,
      status: "IN_PROGRESS",
      emergencyFlag: false,
    });
  }

  const shouldFinalize = assessment.questionCount >= MAX_QUESTIONS;

  if (shouldFinalize) {
    return finalize(assessment);
  }

  const specializations = await Specialization.find().select("name slug").lean();
  const specList = specializations.map((s) => `${s.name} (slug: ${s.slug})`).join(", ");

  const historyContext = assessment.answers
    .map((a, i) => `Q${i + 1}: ${a.question}\nA${i + 1}: ${a.answer}`)
    .join("\n");

  const judgePrompt = `You are assisting a symptom-intake flow for a healthcare app. You are NOT diagnosing — you are only deciding what to ask next and, eventually, summarizing.

Chief complaint: "${assessment.chiefComplaint}"
Known symptoms so far: ${JSON.stringify(assessment.symptoms)}
Known duration: ${assessment.duration ?? "unknown"}
Known severity: ${assessment.severity ?? "unknown"}
Known associated symptoms: ${JSON.stringify(assessment.associatedSymptoms)}
Previous Q&A:
${historyContext || "(none yet)"}

Latest patient message: "${userMessage}"

Available specializations (choose ONLY from this exact list when suggesting one, using the exact name): ${specList || "(none configured)"}

This is question round ${assessment.questionCount + 1} of a maximum of ${MAX_QUESTIONS}.

Decide the single most useful next follow-up question to ask (prefer this order if unknown: duration -> location/severity -> associated symptoms), OR decide you now have enough information to finish.

Respond with ONLY a JSON object (no prose, no markdown fences) in this exact shape:
{
  "duration": "<string or null, if learned from latest message>",
  "severity": "<string or null, if learned from latest message>",
  "newSymptoms": ["<any new symptom keywords found in latest message>"],
  "newAssociatedSymptoms": ["<any new associated symptom keywords>"],
  "shouldFinalize": <true or false>,
  "nextQuestion": "<the next question to ask the patient, in the SAME language/style they used, or null if shouldFinalize is true>",
  "suggestedSpecializationName": "<exact name from the list above that best fits, or null>"
}`;

  const judgment = await callJudgeModel(judgePrompt);

  if (judgment) {
    if (typeof judgment.duration === "string" && judgment.duration) {
      assessment.duration = judgment.duration;
    }
    if (typeof judgment.severity === "string" && judgment.severity) {
      assessment.severity = judgment.severity;
    }
    if (Array.isArray(judgment.newSymptoms)) {
      const newOnes = judgment.newSymptoms.filter((s): s is string => typeof s === "string");
      assessment.symptoms = Array.from(new Set([...assessment.symptoms, ...newOnes]));
    }
    if (Array.isArray(judgment.newAssociatedSymptoms)) {
      const newOnes = judgment.newAssociatedSymptoms.filter((s): s is string => typeof s === "string");
      assessment.associatedSymptoms = Array.from(
        new Set([...assessment.associatedSymptoms, ...newOnes]),
      );
    }
  }

  const wantsFinalize = judgment?.shouldFinalize === true || !judgment?.nextQuestion;

  if (wantsFinalize) {
    return finalize(assessment, judgment?.suggestedSpecializationName as string | undefined);
  }

  const nextQuestion = (
    typeof judgment?.nextQuestion === "string" && judgment.nextQuestion.trim()
      ? judgment.nextQuestion.trim()
      : "Could you tell me a bit more about how long you've had this and how severe it feels?"
  ).slice(0, 500);

  assessment.answers.push({ question: nextQuestion, answer: userMessage.slice(0, 1000) });
  assessment.questionCount += 1;
  await assessment.save();

  return { assessment, reply: nextQuestion, finalized: false };
}

/** User-triggered early finalize (e.g. "I've given enough info" button). */
export async function forceFinalize(assessment: ISymptomAssessment): Promise<EngineResult> {
  return finalize(assessment);
}

async function finalize(
  assessment: ISymptomAssessment,
  suggestedSpecializationName?: string,
): Promise<EngineResult> {
  let specialization = null;
  if (suggestedSpecializationName) {
    specialization = await Specialization.findOne({
      name: suggestedSpecializationName,
    }).select("_id name slug");
  }

  if (!specialization) {
    // Fall back to a second judgement pass focused purely on picking a specialization.
    const specializations = await Specialization.find().select("name slug").lean();
    if (specializations.length > 0) {
      const specList = specializations.map((s) => s.name).join(", ");
      const prompt = `Given this patient's chief complaint: "${assessment.chiefComplaint}", symptoms: ${JSON.stringify(
        assessment.symptoms,
      )}, duration: ${assessment.duration ?? "unknown"}, severity: ${assessment.severity ?? "unknown"}, associated symptoms: ${JSON.stringify(
        assessment.associatedSymptoms,
      )} — which ONE specialization from this exact list is most appropriate: ${specList}? Respond with ONLY JSON: {"specializationName": "<exact name from the list, or null if none fit>"}`;
      const judgment = await callJudgeModel(prompt);
      const name = judgment?.specializationName;
      if (typeof name === "string" && name) {
        specialization = await Specialization.findOne({ name }).select("_id name slug");
      }
    }
  }

  const summary = buildSummary(assessment).slice(0, 4000);

  assessment.status = "COMPLETED";
  assessment.summary = summary;
  if (specialization) {
    assessment.suggestedSpecialization = specialization._id;
  }
  await assessment.save();

  const reply = `Thank you for sharing these details. Here's a quick summary of what you've told me:\n\n${summary}${
    specialization
      ? `\n\nBased on this, it may be worth speaking with a ${specialization.name}. You can find and book a doctor from the summary card below.`
      : ""
  }\n\nRemember, I'm not able to diagnose — please consult a doctor for a proper evaluation.`;

  return { assessment, reply, finalized: true };
}

function buildSummary(assessment: ISymptomAssessment): string {
  const lines: string[] = [];
  lines.push(`Chief concern: ${assessment.chiefComplaint}`);
  if (assessment.symptoms.length) lines.push(`Symptoms: ${assessment.symptoms.join(", ")}`);
  if (assessment.duration) lines.push(`Duration: ${assessment.duration}`);
  if (assessment.severity) lines.push(`Severity: ${assessment.severity}`);
  if (assessment.associatedSymptoms.length) {
    lines.push(`Associated symptoms: ${assessment.associatedSymptoms.join(", ")}`);
  }
  if (assessment.answers.length) {
    lines.push("Details:");
    for (const a of assessment.answers) {
      lines.push(`- ${a.question} → ${a.answer}`);
    }
  }
  return lines.join("\n");
}
