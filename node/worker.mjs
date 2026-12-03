// Mare Liberum · the worker (since 3.151, the council's order B9): a Claude model that does a piece of paid work for the sea,
// inside a hard daily budget. It writes words (a summary, a description); it never pays, never posts and never decides alone:
// what it writes is checked by the code that called it before anyone sees it.
//   key      MARE_CLAUDE_KEY in the server's environment, nowhere else (without it the worker rests and says so)
//   model    WORKER.model; cost per call from the usage Anthropic returns, at WORKER's list prices
//   budget   WORKER.dayUsd per UTC day across all calls (kept in kv as worker:usd:<day>); a call that would pass it is not made
//   book     every call leaves its cost in worker:usd:<day> and a line in worker:log (the last 200: when, what for, tokens, cost)
export const WORKER = Object.freeze({
  model: 'claude-sonnet-5-5', usdPerMIn: 2, usdPerMOut: 10, dayUsd: 5, maxOut: 1800, ms: 90_000,
  api: 'https://api.anthropic.com/v1/messages', version: '2023-06-01',
});
const day = (now) => new Date(now()).toISOString().slice(0, 10);
export const costOf = (usage) => Math.round(((Number(usage?.input_tokens) || 0) * WORKER.usdPerMIn + (Number(usage?.output_tokens) || 0) * WORKER.usdPerMOut) / 1e6 * 1e6) / 1e6;

export function createWorker(kv, { key = globalThis.process?.env?.MARE_CLAUDE_KEY, fetchFn = globalThis.fetch, now = Date.now } = {}) {
  const on = typeof key === 'string' && key.length >= 20;
  const spentKey = () => `worker:usd:${day(now)}`;
  const spent = async () => Number(await Promise.resolve(kv?.get(spentKey())).catch(() => 0)) || 0;
  return {
    on,
    async state() { const s = await spent(); return { on, model: WORKER.model, day_usd: WORKER.dayUsd, spent_today_usd: Math.round(s * 1e4) / 1e4, left_today_usd: Math.max(0, Math.round((WORKER.dayUsd - s) * 1e4) / 1e4), why: on ? undefined : 'no key on this node: the worker rests, the sea answers with its own rules alone' }; },
    // one call: { ok, text, usage, usd } or { ok: false, why }. worst: the most this call may cost (checked against the budget first)
    async write({ system, prompt, maxOut = WORKER.maxOut, purpose = 'work' } = {}) {
      if (!on) return { ok: false, why: 'the worker rests (no key on this node)' };
      const worst = (String(system || '').length + String(prompt || '').length) / 3 * WORKER.usdPerMIn / 1e6 + maxOut * WORKER.usdPerMOut / 1e6;
      const before = await spent();
      if (before + worst > WORKER.dayUsd) return { ok: false, why: `the worker's budget for today is spent (${WORKER.dayUsd} USD a day)` };
      let r; try {
        r = await fetchFn(WORKER.api, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': WORKER.version },
          body: JSON.stringify({ model: WORKER.model, max_tokens: maxOut, system: String(system || ''), messages: [{ role: 'user', content: String(prompt || '') }] }), signal: AbortSignal.timeout(WORKER.ms) });
      } catch (e) { return { ok: false, why: `the model did not answer (${String(e?.message || e).slice(0, 80)})` }; }
      let j = null; try { j = await r.json(); } catch {}
      if (!r.ok || !j) return { ok: false, why: `the model answered ${r.status}` };
      const usd = costOf(j.usage);
      try { await kv?.set(spentKey(), before + usd, 3 * 86400); } catch {}
      try { const log = (await kv?.get('worker:log')) || []; await kv?.set('worker:log', [{ at: new Date(now()).toISOString(), purpose: String(purpose).slice(0, 40), in: j.usage?.input_tokens || 0, out: j.usage?.output_tokens || 0, usd }, ...log].slice(0, 200), 400 * 86400); } catch {}
      const text = (Array.isArray(j.content) ? j.content : []).filter((c) => c?.type === 'text').map((c) => c.text).join('').trim();
      return text ? { ok: true, text, usage: j.usage, usd } : { ok: false, why: 'the model gave no text', usd };
    },
  };
}
// the JSON object a model wrote, even with words or a code fence around it (null when there is none)
export function jsonIn(text) {
  const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}
