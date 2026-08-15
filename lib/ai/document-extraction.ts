import "server-only";
import { getGroqClient, AI_MODEL } from "@/lib/ai/client";

export type ExtractedMedicine = {
  name: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
};

export type ExtractedReportValue = {
  testName: string;
  value?: string;
  referenceRange?: string;
  outOfRange?: boolean;
  note?: string;
};

export type PrescriptionExtraction = {
  medicines: ExtractedMedicine[];
  extractionNote: string;
};

export type ReportExtraction = {
  reportValues: ExtractedReportValue[];
  plainExplanation: string;
  extractionNote: string;
};

type SupportedMimeType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

function toImageMediaType(mimeType: string): SupportedMimeType {
  if (
    mimeType === "image/jpeg" ||
    mimeType === "image/png" ||
    mimeType === "image/webp" ||
    mimeType === "image/gif"
  ) {
    return mimeType;
  }
  // Default fallback; callers should only pass image mime types.
  return "image/jpeg";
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

async function callVisionModel(base64Image: string, mimeType: string, prompt: string): Promise<string | null> {
  const client = getGroqClient();
  const response = await client.chat.completions.create({
    model: AI_MODEL,
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: `data:${toImageMediaType(mimeType)};base64,${base64Image}` },
          },
          { type: "text", text: prompt },
        ],
      },
    ],
  });
  return response.choices[0]?.message?.content ?? null;
}

export async function extractPrescription(
  base64Image: string,
  mimeType: string,
): Promise<PrescriptionExtraction> {
  const prompt = `You are extracting information from a photo of a medical prescription for a healthcare app. You must extract ONLY what is legibly present in the image — never invent or infer medicines, dosages, or instructions that are not clearly readable.

Respond with ONLY a JSON object (no prose, no markdown fences) in this exact shape:
{
  "medicines": [
    { "name": "<medicine name as written>", "dosage": "<or null>", "frequency": "<or null>", "duration": "<or null>", "instructions": "<or null>" }
  ],
  "extractionNote": "<a short note clearly stating what, if anything, was unreadable, ambiguous, or partially legible. If everything was clear, say so.>"
}

If the image does not appear to be a prescription, or nothing is legible, return an empty medicines array and explain why in extractionNote.`;

  try {
    const text = await callVisionModel(base64Image, mimeType, prompt);
    const parsed = text ? extractJson(text) : null;

    const medicines = Array.isArray(parsed?.medicines)
      ? (parsed.medicines as unknown[])
          .filter((m): m is Record<string, unknown> => !!m && typeof m === "object")
          .map((m) => ({
            name: typeof m.name === "string" ? m.name : "Unknown",
            dosage: typeof m.dosage === "string" ? m.dosage : undefined,
            frequency: typeof m.frequency === "string" ? m.frequency : undefined,
            duration: typeof m.duration === "string" ? m.duration : undefined,
            instructions: typeof m.instructions === "string" ? m.instructions : undefined,
          }))
      : [];

    const extractionNote =
      typeof parsed?.extractionNote === "string"
        ? parsed.extractionNote
        : "Automatic extraction could not fully parse this image; please verify against the original file.";

    return { medicines, extractionNote };
  } catch (err) {
    console.error("extractPrescription failed", err);
    return {
      medicines: [],
      extractionNote:
        "Automatic extraction failed for this image. The original file remains available for your own reference.",
    };
  }
}

export async function extractReport(base64Image: string, mimeType: string): Promise<ReportExtraction> {
  const prompt = `You are extracting information from a photo of a medical lab report for a healthcare app. You must extract ONLY what is legibly present in the image — never invent or infer test values, reference ranges, or results that are not clearly readable. You are NOT diagnosing.

Respond with ONLY a JSON object (no prose, no markdown fences) in this exact shape:
{
  "reportValues": [
    { "testName": "<test name as written>", "value": "<or null>", "referenceRange": "<or null>", "outOfRange": <true, false, or null if unknown>, "note": "<or null>" }
  ],
  "plainExplanation": "<a simple, plain-language explanation in Bangla of what these kinds of values generally mean, written for a non-medical reader. This must NOT be a diagnosis — just general, educational context about what the tests generally measure.>",
  "extractionNote": "<a short note clearly stating what, if anything, was unreadable, ambiguous, or partially legible. If everything was clear, say so.>"
}

If the image does not appear to be a lab report, or nothing is legible, return an empty reportValues array and explain why in extractionNote.`;

  try {
    const text = await callVisionModel(base64Image, mimeType, prompt);
    const parsed = text ? extractJson(text) : null;

    const reportValues = Array.isArray(parsed?.reportValues)
      ? (parsed.reportValues as unknown[])
          .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
          .map((v) => ({
            testName: typeof v.testName === "string" ? v.testName : "Unknown",
            value: typeof v.value === "string" ? v.value : undefined,
            referenceRange: typeof v.referenceRange === "string" ? v.referenceRange : undefined,
            outOfRange: typeof v.outOfRange === "boolean" ? v.outOfRange : undefined,
            note: typeof v.note === "string" ? v.note : undefined,
          }))
      : [];

    const plainExplanation =
      typeof parsed?.plainExplanation === "string" ? parsed.plainExplanation : "";

    const extractionNote =
      typeof parsed?.extractionNote === "string"
        ? parsed.extractionNote
        : "Automatic extraction could not fully parse this image; please verify against the original file.";

    return { reportValues, plainExplanation, extractionNote };
  } catch (err) {
    console.error("extractReport failed", err);
    return {
      reportValues: [],
      plainExplanation: "",
      extractionNote:
        "Automatic extraction failed for this image. The original file remains available for your own reference.",
    };
  }
}
