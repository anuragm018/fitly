// src/config/groq.js
const apiKey = process.env.GROQ_API_KEY?.trim();
const isPlaceholder =
  !apiKey || /your[-_ ]?|placeholder|change|xxxx|here/i.test(apiKey);

export const groqConfigured = !isPlaceholder;
export const groqApiKey = isPlaceholder ? null : apiKey;
export const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
export const GROQ_BASE_URL =
  process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';

if (!groqConfigured) {
  console.warn(
    '⚠️  GROQ_API_KEY is missing or a placeholder — AI analysis is unavailable. Set a real key in server/.env'
  );
}
