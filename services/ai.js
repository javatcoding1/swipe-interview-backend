// backend/services/ai.js (CommonJS + dynamic import for ESM package)
const MODEL_ID = 'gemini-2.5-flash';
const ROLE = 'Full-Stack (React/Node)';
const systemGuard = `You are an interview AI for ${ROLE}.
Write concise, practical questions. No answers or explanations.`;

// If Node <18, uncomment to polyfill fetch:
// const fetchPoly = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
// if (typeof global.fetch !== 'function') global.fetch = fetchPoly;

const apiKey = process.env.GEMINI_API_KEY;

let _ai = null;          // cached GoogleGenAI client
let _genaiMod = null;    // cached module namespace

async function getAI() {
  if (_ai) return _ai;
  if (!apiKey) {
    console.warn('[AI] GEMINI_API_KEY missing — using fallbacks.');
    return null;
  }
  // ESM dynamic import from CommonJS:
  _genaiMod = await import('@google/genai'); // <-- key fix
  const { GoogleGenAI } = _genaiMod;
  _ai = new GoogleGenAI({ apiKey, apiVersion: 'v1' });
  return _ai;
}

function difficultyFromIndex(i) {
  const n = Number.isFinite(i) ? i : 0;
  if (n < 2) return 'Easy';
  if (n < 4) return 'Medium';
  return 'Hard';
}

function bank(difficulty) {
  const q = {
    Easy: [
      'What are the differences between state and props in React?',
      'How does the middleware chain execute in Express?'
    ],
    Medium: [
      'Design JWT-based auth for a React frontend and Node/Express backend.',
      'How would you reduce unnecessary re-renders in a large React list?'
    ],
    Hard: [
      'Describe a production-ready CI/CD pipeline for a monorepo (React web + Node API).',
      'Design a paginated, cached search API for high traffic. What trade-offs do you make?'
    ]
  };
  return q[difficulty] || q.Easy;
}

/** Generate ONE question by index (0..5). */
async function generateQuestion(indexRaw) {
  const index = Math.max(0, Math.min(5, parseInt(indexRaw ?? 0, 10)));
  const difficulty = difficultyFromIndex(index);

  const ai = await getAI();
  if (!ai) return { question: bank(difficulty)[index % 2], difficulty };

  const prompt = `${systemGuard}

Give ONE ${difficulty} interview question for ${ROLE}.
Constraints:
- Only the question text (one line if possible)
- No preface, no numbering, no extra commentary
- Focus on: React hooks/state, component patterns, Node/Express, REST, auth, testing, performance, deployments`;

  try {
    const resp = await ai.models.generateContent({ model: MODEL_ID, contents: prompt });
    const text = (resp.text || '').trim();
    const first = text.split('\n').map(s => s.trim()).filter(Boolean)[0] || text;
    return { question: first || bank(difficulty)[index % 2], difficulty };
  } catch (err) {
    console.error('[AI] generateQuestion error:', err?.message || err);
    return { question: bank(difficulty)[index % 2], difficulty };
  }
}

/** Score answer 0–10 + feedback. */
async function scoreAnswer({ question, answer, difficulty }) {
  const ai = await getAI();
  if (!ai) return { score: 5, feedback: 'Fallback scorer (no GEMINI_API_KEY).' };

  const prompt = `${systemGuard}

Question (difficulty: ${difficulty || 'Unknown'}): ${question}
Candidate Answer: ${answer}

Score 0-10 (integer) and provide 1-2 sentences of feedback.
Return JSON ONLY (no backticks, no prose):
{"score": <0-10>, "feedback": "..." }`;

  try {
    const resp = await ai.models.generateContent({ model: MODEL_ID, contents: prompt });
    const raw = (resp.text || '').replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw);
    const score = Math.max(0, Math.min(10, parseInt(parsed.score ?? 0, 10)));
    return { score, feedback: parsed.feedback || '' };
  } catch (err) {
    console.error('[AI] scoreAnswer error:', err?.message || err);
    return { score: 5, feedback: 'Scoring failed. Provide a more structured answer next time.' };
  }
}

/** Finalize transcript. */
async function finalize({ transcript }) {
  const sum = (transcript?.questions || []).reduce((a, q) => a + (q.aiScore || 0), 0);

  const ai = await getAI();
  if (!ai) return { final_score: sum, summary: 'Fallback summary (no GEMINI_API_KEY).', key_points: [] };

  const prompt = `${systemGuard}

You will output:
1) final_score: 0-60 integer
2) summary: 3-4 lines describing strengths/weaknesses/role fit
3) key_points: 3 concise bullets

Transcript JSON:
${JSON.stringify(transcript || {}, null, 2)}

Return JSON only:
{"final_score": <int>, "summary": "...", "key_points": ["...","...","..."]}`;

  try {
    const resp = await ai.models.generateContent({ model: MODEL_ID, contents: prompt });
    const raw = (resp.text || '').replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw);
    return {
      final_score: Number.isFinite(parsed.final_score) ? parsed.final_score : sum,
      summary: parsed.summary || '',
      key_points: Array.isArray(parsed.key_points) ? parsed.key_points : []
    };
  } catch (err) {
    console.error('[AI] finalize error:', err?.message || err);
    return { final_score: sum, summary: 'Finalization failed (AI error).', key_points: [] };
  }
}

module.exports = { generateQuestion, scoreAnswer, finalize, difficultyFromIndex };
