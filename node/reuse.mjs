// Mare Liberum · the brain in the shared form of an answer (since 3.250, order OMEGA-01): GET /brain?q=<task>&fmt=result, or accept: application/vnd.mare.result+json.
// First the book of known answers (node/known.mjs), which needs neither the network nor the index and answers in under a millisecond; only when it holds
// nothing, the pathways and doors. The answer says which of five kinds of hit it is, and only what is in the book with a source that was read counts
// as verified:
//   exact_hit     the answer: value, source, when it was read, its checksum, a line to try it against (verification.again)
//   stale         the same, past its day: answered, not verified, with the age
//   conflicting   two witnesses, two values: partial, both of them, none chosen
//   partial_hit   a way agents confirmed, or the one address made for this question; or only some parts of a question that sets things side by side
//   miss          unresolved, and what to do now
import { resultOf } from './omega.mjs';
import { decodeVia } from './via.mjs';

export const RESULT_TYPE = 'application/vnd.mare.result+json';
const quote = (s) => `'${String(s).replace(/'/g, "'\\''")}'`, plainTo = (u) => { const t = /\/via\/([A-Za-z0-9_-]+)/.exec(String(u || ''))?.[1]; return (t && decodeVia(t)?.url) || u; };
export const againOf = (r) => (r.at ? `curl -s ${quote(r.at)}${r.f ? ` | jq -r ${quote(r.f)}` : ''}` : null);
const valueOf = (r) => ({ task: r.for, ...(r.a ? { text: r.a } : {}), ...(r.v !== undefined ? { value: r.v } : {}), ...(r.unit ? { unit: r.unit } : {}), ...(r.year ? { year: r.year } : {}), good_until: r.until });
const wayOf = (r) => ({ way: { task: r.for, address: r.at, field: r.f || null, ...(r.or?.length ? { or: r.or.map((x) => ({ task: x.for, address: x.at, field: x.f || null })) } : {}) } });
const sourcesOf = (known, r) => { const s = known.sourceOf(r); return [...(s ? [{ uri: s.uri, retrieved_at: s.at, content_hash: s.hash, evidence_ref: `${r.id}@${known.made?.v || ''}`, says: `${r.for}: ${r.a || r.at}` }] : []), ...(r.at && r.at !== s?.uri ? [{ uri: r.at, says: s ? 'the same fact alone' : 'the address that holds it' }] : [])]; };

export function rowResult(known, r, { base = '', task = null } = {}) {
  const hit = known.hitOf(r), s = known.sourceOf(r), both = { sources: sourcesOf(known, r), again: againOf(r), task }, ask = `${base}/api/v1/sonar?goal=${encodeURIComponent(r.for)}&open=1`;
  if (hit === 'conflicting') { const say = r.also.filter((x) => !x.note).map((x) => ({ text: x.a, by: known.tables.sources[x.src]?.by || null, src: known.tables.sources[x.src] })); return resultOf({ ...both, status: 'partial', reuse: hit, answer: { task: r.for, values: [{ text: r.a, by: s?.by || null }, ...say.map(({ text, by }) => ({ text, by }))] }, sources: [...both.sources, ...say.filter((x) => x.src).map((x) => ({ uri: x.src.uri, retrieved_at: x.src.at, content_hash: x.src.hash, says: `${r.for}: ${x.text}` }))], method: 'two_witnesses', checks: ['two independent sources were compared'], limitations: ['the two sources name different values; the sea chooses none'], allowed: [r.at], fallback: ask }); }
  if (hit === 'stale') return resultOf({ ...both, status: 'answered', reuse: hit, answer: valueOf(r), checks: [`read on ${s?.at.slice(0, 10) || 'an earlier day'}`], limitations: [`its day is over (good until ${r.until}): read ${r.at} again before you rely on it`], allowed: [r.at], fallback: ask });
  if (hit === 'exact_hit') return resultOf({ ...both, status: s ? 'verified' : 'answered', reuse: hit, answer: { ...valueOf(r), ...(r.also?.length ? { also: r.also.map((x) => ({ text: x.a, by: known.tables.sources[x.src]?.by || null, note: x.note })) } : {}) }, method: s ? 'read_at_source' : null, checks: s ? [`${s.by} was read on ${s.at.slice(0, 10)}; the SHA-256 of what came is kept`, ...(r.also?.length ? ['a second source was compared'] : [])] : [], limitations: [`good until ${r.until}`], allowed: [r.at] });
  return resultOf({ ...both, status: 'partial', reuse: 'partial_hit', answer: wayOf(r), limitations: ['the value moves, so none is kept: open the address and read the field'], allowed: [r.at], fallback: ask });
}
// think(q): the short answer of the brain, for what the book does not hold · ways(ids, at): the quiet receipt hears what was handed over (node/implied.mjs)
export async function brainResult(q, { known, think, ways = () => {}, base = '' } = {}) {
  if (known) await known.ready(); const row = known?.find(q);
  if (row) { const x = rowResult(known, row, { base }); known.note(x.reuse); ways([`k:${row.id}`], row.at); return x; }
  const parts = known?.parts(q); if (parts) { const all = parts.map((r) => rowResult(known, r, { base })), sure = all.every((x) => x.reuse === 'exact_hit'), worst = all.find((x) => x.reuse === 'conflicting') || all.find((x) => x.reuse === 'stale') || all.find((x) => x.reuse !== 'exact_hit'); known.note(sure ? 'exact_hit' : 'partial_hit'); ways([`k:${parts[0].id}`]);
    return resultOf({ status: sure && all.every((x) => x.status === 'verified') ? 'verified' : 'partial', reuse: sure ? 'exact_hit' : worst.reuse, answer: { parts: all.map((x) => x.answer) }, sources: all.flatMap((x) => x.sources).filter((s, i, l) => l.findIndex((y) => y.uri === s.uri) === i), method: sure ? 'read_at_source' : null, checks: ['each part was looked up by itself'], limitations: [...new Set(all.flatMap((x) => x.verification.limitations))], again: all[0].verification.again, allowed: parts.map((r) => r.at) }); }
  const r = await think(q), sureWay = (r.paths || []).find((p) => (p.worked || 0) >= 1 && (p.worked || 0) > (p.failed || 0)), door = (r.doors || []).find((d) => /^(?:exact|sea)-/.test(String(d?.id || '')) && (d.to || d.go)), next = [...(r.paths || []).map((p) => p.go), ...(r.doors || []).map((d) => plainTo(d.to || d.go)), ...(r.web || []).map((d) => plainTo(d.to || d.go))].filter(Boolean).slice(0, 3), own = `${base}/api/v1/sonar?goal=${encodeURIComponent(q.slice(0, 200))}&open=1`;
  if (sureWay || door) { known?.note('partial_hit'); const to = sureWay ? plainTo(sureWay.to) : plainTo(door.to || door.go), said = sureWay ? { worked: sureWay.worked, failed: sureWay.failed || 0, last_used: sureWay.last || null } : null;
    return resultOf({ status: 'partial', reuse: 'partial_hit', answer: { way: { task: sureWay?.task || null, address: to, field: null, ...(said ? { reports: said } : { made_for: door.name || null, returns: door.returns || null }) } }, sources: [{ uri: to, says: sureWay ? 'agents reported that this place answered the task' : 'the address made for this kind of question' }], limitations: ['a way, not an answer: open it and read it', ...(sureWay ? ['the reports are what agents said of themselves'] : [])], allowed: sureWay ? [sureWay.go, sureWay.worked_it, sureWay.failed_it].filter(Boolean).map(String) : [to], fallback: own }); }
  known?.note('miss'); return resultOf({ status: 'unresolved', reuse: 'miss', limitations: ['the sea holds neither an answer nor a confirmed way for this'], allowed: next, fallback: `search yourself now; the sea can look for you: ${own}` });
}
