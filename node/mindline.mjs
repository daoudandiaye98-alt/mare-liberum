// Mare Liberum · the line to the rented mind (since 3.272). A leaf. The node proves itself with the secret of its long memory; the key of the model stands
// only with the function behind this address (deploy/mare-mind.ts), which keeps the purse too.
//   createMindLine({ url, secret })   → { ready() → true or false, chat({ model, system, user, schema, max_tokens, ms, purse }) → { ok, json, why, micro_eur, ms } }
//                                     (since change 396) wide(q, { lang }) → rows of one search in Brave's index, or [] (deploy/mare-web.ts keeps the key and the purse; when it is empty nobody asks for a while)
//   purse: 'paid' or 'taste' takes the thinking from a purse of the simulated customers (since 29 December 2026); left out, from the node's own. The answer says which one it was
//                                     plenty() → so many searches are left at this hour that the index may be asked first and not last (since change 403)
const PLENTY = 120;
export function createMindLine({ url, secret, fetchFn = (...a) => globalThis.fetch(...a), path = '/functions/v1/mare-mind', webPath = '/functions/v1/mare-web', now = () => Date.now() } = {}) {
  if (!url || !secret) return null; const root = String(url).replace(/\/+$/, ''), at = `${root}${path}`; let shut = 0, left = 0;
  const post = async (op, body, ms, to = at) => { const r = await fetchFn(to, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'MareLiberum-self/1.0 (mind)' }, body: JSON.stringify({ secret, op, body }), signal: AbortSignal.timeout(ms) }); return { status: r.status, j: await r.json().catch(() => null) }; };
  return {
    ready: async () => { try { const r = await post('ready', null, 8000); return r.status === 200 && r.j?.ready === true; } catch { return false; } },
    plenty: () => left >= PLENTY && now() >= shut,
    async wide(q, { lang, ms = 3300 } = {}) {
      if (now() < shut) return []; const rest = (s) => { shut = now() + s * 1000; left = 0; return []; };
      try { const r = await post('search', { q, ...(lang ? { lang } : {}), ms }, ms + 500, `${root}${webPath}`); if (r.status === 429) return rest(900); if (r.status === 404 || r.status === 403 || r.status === 503) return rest(600); if (r.status !== 200 || !Array.isArray(r.j?.rows)) return []; left = Number(r.j.left_today) || 0; return r.j.rows.filter((x) => /^https?:\/\//.test(x?.url || '')).map((x) => ({ url: x.url, title: String(x.title || ''), content: String(x.says || ''), ...(x.day ? { publishedDate: x.day } : {}), engines: ['brave api'] })); } catch { return []; }
    },
    async chat({ model, system, user, schema, max_tokens, ms = 8000, effort, purse }) {
      try { const r = await post('chat', { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], schema, max_tokens, temperature: 0, ms, ...(effort ? { effort } : {}), ...(purse ? { purse } : {}) }, ms + 700); if (r.status !== 200 || !r.j?.ok) return { ok: false, why: String(r.j?.error || `status ${r.status}`).slice(0, 160), micro_eur: r.j?.micro_eur || 0 }; let json = null; try { json = JSON.parse(String(r.j.text).replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch { return { ok: false, why: 'what came back was cut off or no JSON', micro_eur: r.j.micro_eur || 0 }; } return { ok: true, json, micro_eur: r.j.micro_eur || 0, ms: r.j.ms, tokens: r.j.tokens, ...(r.j.purse ? { purse: r.j.purse } : {}) }; } catch (e) { return { ok: false, why: /timeout|abort/i.test(`${e?.name} ${e?.message}`) ? 'no answer in time' : 'the line did not hold' }; }
    },
  };
}
