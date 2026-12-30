// Mare Liberum · the line to the rented mind (since 3.272). A leaf. The node proves itself with the secret of its long memory; the key of the model stands
// only with the function behind this address (deploy/mare-mind.ts), which keeps the purse too.
//   createMindLine({ url, secret, pace })   → { ready() → true or false, chat({ model, system, user, schema, max_tokens, ms, purse }) → { ok, json, why, micro_eur, ms } }
//                                     (since change 396) wide(q, { lang }) → rows of one search in Brave's index, or [] (deploy/mare-web.ts keeps the key and the purse; when it is empty nobody asks for a while)
//   purse: 'paid' or 'taste' takes the thinking from a purse of the simulated customers (since 29 December 2026); left out, from the node's own. The answer says which one it was
// (since 30 December 2026) Hetzner lets a hundred calls a minute through to each model, whoever asks. A catalogue of thousands of pictures would take them all, and a visitor who waits at the front desk of a shop
// would get no answer. So the lines share one count: a thought goes out at once and is counted; a look at a picture takes its turn, for a catalogue only while fewer than `bulk` calls went to this model in the
// last minute, for somebody who waits for it while fewer than `soon` did. A model that says it has too much to do is left alone for as long as it says
//   createPace() → { note(model), turn(model, many, ms) → true, or false when no turn came in time, hold(model, seconds), load(model) }
//   A list of models instead of one: whichever has room first takes the turn, and its name comes back. room: { model: [for a catalogue, for somebody who waits] } where a model takes more than the others
// the room of the models that take more than the others, as Hetzner gives it to this account
export const ROOM = Object.freeze({ flash: Object.freeze([150, 185]) });
export function createPace({ bulk = 70, soon = 92, room = ROOM, now = Date.now, sleep = (ms) => new Promise((ok) => { setTimeout(ok, ms); }) } = {}) {
  const went = new Map(), rests = new Map(), of = (m) => { const l = went.get(m) || [], t = now() - 60_000; while (l.length && l[0] <= t) l.shift(); went.set(m, l); return l; }, mostOf = (m, many) => room[m]?.[many ? 0 : 1] ?? (many ? bulk : soon);
  return {
    note(m) { of(m).push(now()); }, hold(m, s) { rests.set(m, Math.max(rests.get(m) || 0, now() + 1000 * Math.min(120, Math.max(1, Number(s) || 10)))); }, load: (m) => of(m).length,
    async turn(m, many, ms) { const end = now() + ms; for (;;) { const t = now(); let next = Infinity; for (const x of [m].flat()) { const most = mostOf(x, many), l = of(x), r = rests.get(x) || 0; if (r <= t && l.length < most) { l.push(t); return Array.isArray(m) ? x : true; } next = Math.min(next, Math.max(r, l.length < most ? 0 : l[l.length - most] + 60_001)); } if (next > end) return false; await sleep(Math.max(50, next - t)); } },
  };
}
//   plenty() → so many searches are left at this hour that the index may be asked first and not last (since change 404)
const PLENTY = 120;
export function createMindLine({ url, secret, fetchFn = (...a) => globalThis.fetch(...a), path = '/functions/v1/mare-mind', webPath = '/functions/v1/mare-web', now = () => Date.now(), pace = null } = {}) {
  if (!url || !secret) return null; const root = String(url).replace(/\/+$/, ''), at = `${root}${path}`; let shut = 0, left = 0;
  const post = async (op, body, ms, to = at) => { const r = await fetchFn(to, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'MareLiberum-self/1.0 (mind)' }, body: JSON.stringify({ secret, op, body }), signal: AbortSignal.timeout(ms) }); return { status: r.status, j: await r.json().catch(() => null) }; };
  return {
    ready: async () => { try { const r = await post('ready', null, 8000); return r.status === 200 && r.j?.ready === true; } catch { return false; } },
    // up to 128 texts as vectors of one byte a number (bge-m3, made one long, so that a product of two is their likeness): → { ok, dims, i8: Int8Array, micro_eur }
    async embed(list, { purse, ms = 20_000 } = {}) {
      try { const r = await post('embed', { input: list, ...(purse ? { purse } : {}) }, ms); if (r.status !== 200 || !r.j?.ok) return { ok: false, why: String(r.j?.error || `status ${r.status}`).slice(0, 160) }; const b = Buffer.from(String(r.j.i8), 'base64'); return b.length === r.j.dims * list.length ? { ok: true, dims: r.j.dims, i8: new Int8Array(b.buffer, b.byteOffset, b.length), tokens: r.j.tokens } : { ok: false, why: 'what came back was cut off' }; } catch (e) { return { ok: false, why: /timeout|abort/i.test(`${e?.name} ${e?.message}`) ? 'no answer in time' : 'the line did not hold' }; }
    },
    plenty: () => left >= PLENTY && now() >= shut,
    async wide(q, { lang, ms = 3300 } = {}) {
      if (now() < shut) return []; const rest = (s) => { shut = now() + s * 1000; left = 0; return []; };
      try { const r = await post('search', { q, ...(lang ? { lang } : {}), ms }, ms + 500, `${root}${webPath}`); if (r.status === 429) return rest(900); if (r.status === 404 || r.status === 403 || r.status === 503) return rest(600); if (r.status !== 200 || !Array.isArray(r.j?.rows)) return []; left = Number(r.j.left_today) || 0; return r.j.rows.filter((x) => /^https?:\/\//.test(x?.url || '')).map((x) => ({ url: x.url, title: String(x.title || ''), content: String(x.says || ''), ...(x.day ? { publishedDate: x.day } : {}), engines: ['brave api'] })); } catch { return []; }
    },
    // many: this thought takes its turn like a picture does, behind whoever waits (true: one row of a whole table; false: somebody looks on). Left out, it goes out at once and is counted
    async chat({ model: wanted, system, user, schema, max_tokens, ms = 8000, effort, purse, many }) {
      let model = [wanted].flat()[0]; const waits = pace && many !== undefined, end = Date.now() + 15_000; for (let i = 0; ; i++) {
      if (waits) { const t = await pace.turn(wanted, !!many, end - Date.now()); if (!t) return { ok: false, why: 'too much to do just now' }; if (t !== true) model = t; } else pace?.note(model); try { const r = await post('chat', { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], schema, max_tokens, temperature: 0, ms, ...(effort ? { effort } : {}), ...(purse ? { purse } : {}) }, ms + 700); if (waits && r.status === 429 && /Hetzner/.test(String(r.j?.error))) { pace.hold(model, r.j.retry_after); if (i < 4 && Date.now() < end) continue; } if (r.status !== 200 || !r.j?.ok) return { ok: false, why: String(r.j?.error || `status ${r.status}`).slice(0, 160), micro_eur: r.j?.micro_eur || 0 }; let json = null; try { json = JSON.parse(String(r.j.text).replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch { return { ok: false, why: 'what came back was cut off or no JSON', micro_eur: r.j.micro_eur || 0 }; } return { ok: true, json, micro_eur: r.j.micro_eur || 0, ms: r.j.ms, tokens: r.j.tokens, ...(r.j.purse ? { purse: r.j.purse } : {}) }; } catch (e) { return { ok: false, why: /timeout|abort/i.test(`${e?.name} ${e?.message}`) ? 'no answer in time' : 'the line did not hold' }; }
      }
    },
    // (since 30 December 2026) one look at one picture (deploy/mare-eyes.ts): the same shape as a thought, with the picture beside it
    // many: one of a whole catalogue, which waits for its turn behind whoever waits for an answer now
    async see({ model = 'flash', system, user, image, schema, max_tokens = 400, ms = 25_000, purse, many = false }) {
      const end = Date.now() + (many ? 120_000 : 15_000); for (let i = 0; ; i++) {
      if (pace && !(await pace.turn(model, many, end - Date.now()))) return { ok: false, why: 'too much to do just now' };
      // (measured on 30 December 2026: a model takes some ten calls at one moment and a hundred in a minute, then it says "again in one second": that second is waited for)
      try { const r = await post('see', { model, system, user, image, schema, max_tokens, ms, ...(purse ? { purse } : {}) }, ms + 1500); if (r.status === 429 && /Hetzner/.test(String(r.j?.error)) && pace) { pace.hold(model, r.j.retry_after); if (i < 5 && Date.now() < end) continue; } if (r.status !== 200 || !r.j?.ok) return { ok: false, why: String(r.j?.error || `status ${r.status}`).slice(0, 160) }; let json = null; try { json = JSON.parse(String(r.j.text).replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch { return { ok: false, why: 'what came back was cut off or no JSON' }; } return { ok: true, json, micro_eur: r.j.micro_eur || 0, tokens: r.j.tokens }; } catch (e) { return { ok: false, why: /timeout|abort/i.test(`${e?.name} ${e?.message}`) ? 'no answer in time' : 'the line did not hold' }; }
      }
    },
  };
}
