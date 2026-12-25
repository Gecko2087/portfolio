import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker.mjs';

const good = { results: [3, 1, 2, 4].map(criterion => ({ criterion, line: criterion === 3 ? 8 : 1, reason: 'Motivo.', level: criterion === 3 ? 1 : 2 })) };
const env = (content, allowed = true) => ({ calls: 0, AI: { async run() { env.calls++; return { choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] }; } }, AI_LIMIT: { limit: async () => ({ success: allowed }) }, ASSETS: { fetch: () => new Response('sitio') } });
const post = (context, lang, headers = { Origin: 'https://demo.test' }) => worker.fetch(new Request('https://demo.test/api/call-audit?lang=' + lang, { method: 'POST', headers }), context);

test('rechaza otro origen, otros métodos y el límite alcanzado', async () => {
  assert.equal((await post(env(good), 'es', { Origin: 'https://otro.test' })).status, 403);
  assert.equal((await worker.fetch(new Request('https://demo.test/api/call-audit'), env(good))).status, 405);
  assert.equal((await post(env(good, false), 'es')).status, 429);
});
test('una respuesta incompleta del modelo no llega a la página', async () => {
  for (const bad of ['no es JSON', { results: good.results.slice(1) }, { results: good.results.map(item => ({ ...item, line: 99 })) }, { results: good.results.map(item => ({ ...item, level: 5 })) }]) {
    assert.equal((await post(env(bad), 'es')).status, 502);
  }
});
test('ordena los criterios, convierte las líneas y reutiliza la respuesta', async () => {
  env.calls = 0;
  const context = env(good);
  const first = await (await post(context, 'es')).json();
  assert.deepEqual(first.results.map(item => [item.level, item.line]), [[2, 0], [2, 0], [1, 7], [2, 0]]);
  await post(context, 'es');
  assert.equal(env.calls, 1);
});
