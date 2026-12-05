// src/services/ai.service.js
import { z } from 'zod';
import {
  groqApiKey,
  groqConfigured,
  GROQ_MODEL,
  GROQ_BASE_URL,
} from '../config/groq.js';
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

const endpoint = `${GROQ_BASE_URL}/chat/completions`;

export const analyzeResume = async ({ resumeText, jobDescription, jobTitle }) => {
  if (!groqConfigured) {
    throw new ApiError(
      503,
      'Groq API key is not configured. Add a valid GROQ_API_KEY to server/.env'
    );
  }

  const body = {
    model: GROQ_MODEL,
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `JOB TITLE: ${jobTitle}\n\nJOB DESCRIPTION:\n${jobDescription}\n\nRESUME:\n${resumeText}`,
      },
    ],
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    const aborted = err.name === 'AbortError';
    console.error('Groq request error:', aborted ? 'timed out' : err.message);
    throw new ApiError(
      502,
      aborted
        ? 'Groq API timed out. Please try again.'
        : 'Could not reach Groq API. Check your network and try again.'
    );
  } finally {
    clearTimeout(timeout);
  }

  const rawBody = await res.text();

  if (!res.ok) {
    console.error('Groq error:', res.status, rawBody.slice(0, 500));

    if (res.status === 401 || res.status === 403) {
      throw new ApiError(
        502,
        'Groq API key is invalid or lacks permission. Update GROQ_API_KEY in server/.env'
      );
    }
    if (res.status === 429) {
      throw new ApiError(502, 'Groq rate limit or quota exceeded. Check your Groq account.');
    }
    if (res.status >= 500) {
      throw new ApiError(502, 'Groq service is unavailable right now. Try again shortly.');
    }
    throw new ApiError(502, 'AI analysis failed. Try again.');
  }

  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    throw new ApiError(502, 'AI returned an invalid response. Try again.');
  }

  const raw = data?.choices?.[0]?.message?.content ?? '';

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
    aiModel: GROQ_MODEL,
    tokensUsed: data?.usage?.total_tokens ?? 0,
  };
};
