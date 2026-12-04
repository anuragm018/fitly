// src/config/gemini.js
const apiKey = (process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)?.trim();
const isPlaceholder =
  !apiKey || /your[-_ ]?|placeholder|change|xxxx|here/i.test(apiKey);

export const geminiConfigured = !isPlaceholder;
export const geminiApiKey = isPlaceholder ? null : apiKey;
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

if (!geminiConfigured) {
  console.warn(
    '⚠️  GEMINI_API_KEY is missing or a placeholder — AI analysis is unavailable. Set a real key in server/.env'
  );
}
