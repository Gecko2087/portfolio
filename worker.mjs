import { MODEL, MODEL_NAME, buildRequest, readAnswer } from './src/data/call-model.js';

// The input never changes, so an answer is reused for a while instead of spending the free allowance again.
const FRESH = 10 * 60 * 1000;
const TIMEOUT = 25000;
const answers = new Map();
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

async function audit(env, lang) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT); });
  try {
    const results = readAnswer(await Promise.race([env.AI.run(MODEL, buildRequest(lang)), timeout]));
    return { model: MODEL_NAME, evaluatedAt: Date.now(), results };
  } finally { clearTimeout(timer); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname !== '/api/call-audit') return json({ error: 'not-found' }, 404);
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    if (request.headers.get('Origin') !== url.origin) return json({ error: 'origin' }, 403);
    const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'es';
    const saved = answers.get(lang);
    if (saved && Date.now() - saved.evaluatedAt < FRESH) return json(saved);
    if (!(await env.AI_LIMIT.limit({ key: 'call-audit' })).success) return json({ error: 'busy' }, 429);
    try {
      const answer = await audit(env, lang);
      answers.set(lang, answer);
      return json(answer);
    } catch (failure) {
      console.error('call audit failed:', failure?.message);
      return json({ error: 'model' }, 502);
    }
  },
};
