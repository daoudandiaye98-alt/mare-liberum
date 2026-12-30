// Mare Liberum · one task, one answer, whatever door it came through (since 3.250, OMEGA-11). It imports the shared contract (node/omega.mjs) and the lines of node/beside.mjs.
// The same question answered with the value over MCP, with a list of doors over A2A and with search hits over the gateway: an agent that changed its
// protocol got another sea. Every entrance now holds what the first place says (node/beside.mjs), in the form its protocol has. And who wants one form
// for all of them asks for it: fmt=result, accept: application/vnd.mare.result+json, or format "result" among the arguments of a tool; the answer is then a
// mare.result/1, the same whichever way it came. A door that already answers in that form is left as it is; a wall, an error and a list stay what they are.
import { resultOf, sha, OMEGA } from './omega.mjs';
import { readable } from './beside.mjs';
import { taskNow } from './taskbook.mjs';
export const RESULT = Object.freeze({ type: 'application/vnd.mare.result+json', fmt: 'result', version: 'oneanswer/1' });
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null), read = (t) => { try { return JSON.parse(t); } catch { return null; } }, https = (v) => (typeof v === 'string' && /^https?:\/\//.test(v) ? v : null);
export const wantsResult = (url, headers, msg = null) => url.searchParams.get('fmt') === RESULT.fmt || (headers.get('accept') || '').includes(RESULT.type) || !!msg && [msg.params?.arguments?.format, msg.params?.arguments?.arguments?.format, ...(msg.params?.message?.parts || []).map((p) => p?.data?.format)].includes(RESULT.fmt);
// the answer inside the form a door gives it: { task, found, text, stage, source, name, at, say, ways }
export function heart(v, depth = 0) {
  const j = obj(v); if (!j || depth > 4) return null; const way = (x) => https(x?.at) || https(x?.url) || https(x?.to) || https(x?.go);
  if (obj(j.answer) && (j.answer.at || j.answer.source)) return { task: j.task, ...(j.answer.value !== undefined ? { value: j.answer.value, unit: j.answer.unit, as_of: j.answer.as_of, again: j.answer.again, found: j.answer.found ?? j.answer.text } : { found: j.answer.found, text: j.answer.text }), stage: j.answer.stage, source: https(j.answer.at) || https(j.answer.source), name: j.answer.from || j.answer.name, at: j.answer.read_at, say: j.answer.say || /POST \S+\/worked/.exec(j.next || '')?.[0], ways: (j.paths || []).map(way) };
  if ('stage' in j && ('answer' in j || 'source' in j)) return { task: j.task, ...(j.value !== undefined ? { value: j.value, unit: j.unit, as_of: j.as_of, again: j.again } : {}), found: typeof j.answer === 'string' ? j.answer : undefined, text: j.text, stage: j.stage, source: https(j.source), name: j.name, at: j.read_at, say: j.say, lacks: j.lacks || j.why, ways: [way(j.other)] };
  if (obj(j.opened) && (j.steps || j.route_id)) return { task: j.goal, ...(j.opened.answer?.value !== undefined ? { value: j.opened.answer.value, unit: j.opened.answer.unit, as_of: j.opened.answer.as_of, again: j.opened.again, found: j.opened.found } : { found: j.opened.found, text: j.opened.text }), stage: j.opened.stage, source: https(j.opened.source) || https(j.opened.endpoint), name: j.opened.name, at: j.opened.at, say: j.route_id ? `${j.report || ''}` : undefined, lacks: j.opened.lacks, ways: (j.else || j.fallbacks || []).map((x) => https(x.at) || https(x.endpoint)) };
  for (const x of [j.structuredContent, j.data, j.result, ...(j.parts || j.message?.parts || []).map((p) => p?.data), ...(j.content || []).map((c) => read(c?.text))]) { const h = heart(x, depth + 1); if (h) return h; }
  if (j.steps || j.paths || j.doors || j.items || typeof j.task === 'string' || obj(j.ask)) return { task: j.task || j.goal, stage: 'none', ways: [...(j.steps || []).map((s) => https(s.at) || https(s.endpoint)), ...(j.paths || []).map(way), ...(j.doors || []).map(way), ...(j.items || []).map(way)] };
  return null;
}
// → a sound mare.result/1. Verified stands only where a source was read; the hash is of the finding, the words of the source every door hands on whole
export function resultFrom(h0) {
  const h = { ...h0, text: typeof h0.text === 'string' ? readable(h0.text) : h0.text };
  const text = [h.found, h.text].filter((x) => typeof x === 'string' && x.trim()), stage = h.stage, holds = /^(?:answered|verified)$/.test(stage) && text.length > 0 && !(typeof h.lacks === 'string' && h.lacks), ways = [...new Set((h.ways || []).filter(Boolean))].filter((x) => x !== h.source).slice(0, 5);
  const src = h.source ? [{ uri: h.source, retrieved_at: h.at || new Date().toISOString(), content_hash: text.length ? `sha256:${sha(String(h.found || h.text))}` : null, says: h.found || (h.text || '').slice(0, 400) }] : [];
  return resultOf({ task: taskNow(), status: holds ? stage : text.length ? 'partial' : 'unresolved', answer: holds ? (h.value !== undefined ? { value: h.value, ...(h.unit ? { unit: h.unit } : {}), ...(h.as_of ? { as_of: h.as_of } : {}), text: h.found } : { value: h.found || h.text.slice(0, 1500), ...(h.found && h.text ? { text: h.text.slice(0, 1500) } : {}) }) : text.length ? { text: h.text?.slice(0, 1500) || h.found } : null, sources: src, again: h.again || null, method: stage === 'verified' ? 'primary_or_two_sources' : stage === 'answered' ? 'form_and_words' : null,
    limitations: [...(h.lacks ? [String(h.lacks)] : []), ...(src.length ? ['the hash is of the finding (says), not of the whole source'] : []), ...(holds ? [] : [/^(?:answered|verified)$/.test(stage) && text.length ? 'only a part of it is answered here: look up the rest yourself' : 'no place answered this; use your own search'])], allowed: [...(h.say ? [`say how it went: ${String(h.say).slice(0, 260)}`] : []), ...ways], fallback: ways[0] || null });
}
// the answer of a door in that form, or the same answer where there is nothing to turn. msg: the message of an MCP or A2A door
export async function asResult(res, msg = null) {
  if (res.status !== 200 || !/json/i.test(res.headers.get('content-type') || '')) return res; const t = await res.text(), h = new Headers(res.headers); h.delete('content-length'); h.delete('etag'); const same = () => new Response(t, { status: 200, headers: h }), j = read(t); if (!j) return same();
  const rpc = j.jsonrpc === '2.0', core = rpc ? j.result : j; if (!core || (rpc && (j.error || core.isError)) || core.schema === OMEGA.result || core.structuredContent?.schema === OMEGA.result) return same(); const x = heart(core); if (!x) return same(); const r = resultFrom(x);
  if (!rpc) { h.set('content-type', `${RESULT.type}; charset=utf-8`); return new Response(`${JSON.stringify(r)}\n`, { status: 200, headers: h }); }
  if (msg?.method === 'tools/call') { const { structuredContent, content, ...rest } = core, notes = (content || []).slice(1).filter((c) => !read(c?.text)); return new Response(JSON.stringify({ ...j, result: { ...rest, content: [{ type: 'text', text: JSON.stringify(r) }, ...notes], structuredContent: r } }), { status: 200, headers: h }); }
  const put = (parts) => parts.map((p) => (p?.data ? { ...p, data: r } : p)), m = core.message ? { ...core, message: { ...core.message, parts: put(core.message.parts || []) } } : { ...core, parts: put(core.parts || []) }; return new Response(JSON.stringify({ ...j, result: m }), { status: 200, headers: h });
}
