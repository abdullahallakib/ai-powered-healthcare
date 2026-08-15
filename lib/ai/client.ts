import "server-only";
import OpenAI from "openai";

export const AI_MODEL = "llama-3.3-70b-versatile";

let client: OpenAI | null = null;

/**
 * Lazily-instantiated Groq client singleton, accessed through the
 * OpenAI-compatible SDK pointed at Groq's API. We intentionally do NOT
 * read/validate process.env.GROQ_API_KEY at module load time so the app
 * doesn't crash at build/import if the key isn't configured yet — the error
 * only surfaces when a route actually tries to call the model.
 */
export function getGroqClient(): OpenAI {
  if (client) return client;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured. Set it in your environment to use the AI assistant.",
    );
  }

  client = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
  return client;
}
