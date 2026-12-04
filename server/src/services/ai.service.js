// src/services/ai.service.js
import { z } from 'zod';
import { geminiApiKey, geminiConfigured, GEMINI_MODEL } from '../config/gemini.js';
import { ApiError } from '../utils/apiError.js';

const AnalysisSchema = z.object({
  matchScore: z.number().int().min(0).max(100),
  matchedSkills: z.array(z.string()).max(30),
  missingSkills: z.array(z.string()).max(30),
  suggestions: z.array(z.string()).min(1).max(6),
});

const SYSTEM_PROMPT = `You are an expert technical recruiter and resume coach.
Analyze the RESUME against the JOB DESCRIPTION.
Return ONLY a valid JSON object with this exact shape:
{
  "matchScore": <integer 0-100>,
  "matchedSkills": [<short skill strings present in both>],
  "missingSkills": [<short skill strings required by job but absent from resume>],
  "suggestions": [<3-5 actionable, specific resume improvement strings>]
}
Rules:
- Be strict but fair with matchScore.
- Skills should be concise (e.g., "React", "TypeScript", "REST APIs").
- Suggestions must be concrete ("Add a project using TypeScript"), not generic.
- Do not invent experience. Do not include markdown or commentary.`;

const endpoint = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

export const analyzeResume = async ({ resumeText, jobDescription, jobTitle }) => {
  if (!geminiConfigured) {
    throw new ApiError(
      503,
      'Gemini API key is not configured. Add a valid GEMINI_API_KEY to server/.env'
    );
  }

  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `JOB TITLE: ${jobTitle}\n\nJOB DESCRIPTION:\n${jobDescription}\n\nRESUME:\n${resumeText}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  let res;
  try {
    res = await fetch(
      `${endpoint(GEMINI_MODEL)}?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      }
    );
  } catch (err) {
    const aborted = err.name === 'AbortError';
    console.error('Gemini request error:', aborted ? 'timed out' : err.message);
    throw new ApiError(
      502,
      aborted
        ? 'Gemini API timed out. Please try again.'
        : 'Could not reach Gemini API. Check your network and try again.'
    );
  } finally {
    clearTimeout(timeout);
  }

  const rawBody = await res.text();

  if (!res.ok) {
    console.error('Gemini error:', res.status, rawBody.slice(0, 500));

    if (res.status === 400 && /API key not valid/i.test(rawBody)) {
      throw new ApiError(502, 'Gemini API key is invalid. Update GEMINI_API_KEY in server/.env');
    }
    if (res.status === 401 || res.status === 403) {
      throw new ApiError(502, 'Gemini API key is invalid or lacks permission. Update GEMINI_API_KEY in server/.env');
    }
    if (res.status === 429) {
      throw new ApiError(502, 'Gemini rate limit or quota exceeded. Check your Gemini account.');
    }
    if (res.status === 503) {
      throw new ApiError(502, 'Gemini model is under high demand right now. Try again shortly.');
    }
    if (res.status >= 500) {
      throw new ApiError(502, 'Gemini service is unavailable right now. Try again shortly.');
    }
    throw new ApiError(502, 'AI analysis failed. Try again.');
  }

  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    throw new ApiError(502, 'AI returned an invalid response. Try again.');
  }

  if (data?.promptFeedback?.blockReason) {
    throw new ApiError(502, `AI blocked this request: ${data.promptFeedback.blockReason}`);
  }

  const raw =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('') ?? '';

  if (!raw.trim()) {
    throw new ApiError(502, 'AI returned an empty response. Try again.');
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ApiError(502, 'AI returned invalid JSON. Try again.');
  }

  let result;
  try {
    result = AnalysisSchema.parse(parsed);
  } catch (err) {
    if (err instanceof z.ZodError) {
      throw new ApiError(502, 'AI returned invalid JSON shape');
    }
    throw err;
  }

  return {
    ...result,
    aiModel: GEMINI_MODEL,
    tokensUsed: data?.usageMetadata?.totalTokenCount ?? 0,
  };
};
