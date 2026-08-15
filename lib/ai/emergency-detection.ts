import "server-only";

/**
 * Defense-in-depth keyword/phrase heuristic for emergency symptoms, run
 * BEFORE any LLM call. This is intentionally simple and over-inclusive —
 * false positives just show a safe "seek care now" message, which is an
 * acceptable outcome, whereas false negatives are not.
 */
const EMERGENCY_PATTERNS: RegExp[] = [
  // Chest pain
  /severe\s+chest\s+pain/i,
  /chest\s+pain.*(crushing|radiating|can't\s*breathe|cant\s*breathe)/i,
  /\bবুকে\s*(প্রচণ্ড|তীব্র|অসহ্য)\s*ব্যথা/,
  /বুক\s*ব্যথা.*শ্বাসকষ্ট/,

  // Breathing difficulty
  /can'?t\s+breathe/i,
  /cannot\s+breathe/i,
  /severe\s+(breathing|respiratory)\s+difficulty/i,
  /trouble\s+breathing.*(severe|bad|worse)/i,
  /শ্বাসকষ্ট/,
  /শ্বাস\s*নিতে\s*পারছি\s*না/,
  /দম\s*বন্ধ/,

  // Loss of consciousness
  /loss\s+of\s+consciousness/i,
  /unresponsive/i,
  /passed\s+out/i,
  /fainted/i,
  /unconscious/i,
  /অজ্ঞান/,
  /জ্ঞান\s*হারি/,

  // Severe bleeding
  /severe\s+bleeding/i,
  /uncontrolled\s+bleeding/i,
  /bleeding\s+(heavily|profusely|won'?t\s+stop)/i,
  /রক্তক্ষরণ/,
  /প্রচুর\s*রক্ত\s*পড়/,

  // Stroke signs
  /face\s+drooping/i,
  /slurred\s+speech/i,
  /one[\s-]?sided\s+weakness/i,
  /sudden\s+numbness.*(face|arm|leg)/i,
  /stroke/i,
  /মুখ\s*বেঁকে/,
  /কথা\s*জড়িয়ে/,
  /শরীরের\s*এক\s*পাশ.*অবশ/,

  // Severe allergic reaction / anaphylaxis
  /anaphylaxis/i,
  /throat\s+(is\s+)?(swelling|closing)/i,
  /can'?t\s+swallow/i,
  /severe\s+allergic\s+reaction/i,
  /গলা\s*ফুলে/,
  /গিলতে\s*পারছি\s*না/,

  // Generic high-risk phrasing
  /suicidal|want\s+to\s+die|kill\s+myself|self[\s-]?harm/i,
  /আত্মহত্যা/,
  /heart\s+attack/i,
  /হার্ট\s*অ্যাটাক/,
];

export function detectEmergency(text: string): boolean {
  if (!text) return false;
  return EMERGENCY_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Fixed, safe response returned when detectEmergency() fires. Does not
 * depend on the LLM so it is fast and always available.
 */
export const EMERGENCY_RESPONSE_MESSAGE = `⚠️ What you're describing may be a medical emergency.

Please contact your local emergency services or go to the nearest emergency room immediately. Do not wait for an online response.

If someone is with you, ask them to help you get to care right away. This assistant cannot provide emergency medical care.

আপনার বর্ণনা অনুযায়ী এটি একটি জরুরি চিকিৎসা পরিস্থিতি হতে পারে। অনুগ্রহ করে অবিলম্বে আপনার নিকটস্থ জরুরি বিভাগে (ইমার্জেন্সি) যোগাযোগ করুন বা হাসপাতালে যান।`;
