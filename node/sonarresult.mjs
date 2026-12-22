// Mare Liberum · an answer of the sonar in the form all organs share (since 3.250, node/omega.mjs mare.result/1). A leaf: it reads a ticket and what was
// opened for it, and imports the contract alone. Asked for with fmt=result or accept: application/vnd.mare.result+json; every other answer stays as it was.
//   verified     the value or the passage, from the place that keeps the fact or from two that do not belong together: with its hash, its time and `again`,
//                the one line that disproves it without the sea
//   answered     it holds what was asked, from one place that does not keep the fact itself
//   partial      a place opened and something of the question is missing; limitations name it
//   unresolved   nothing came; next.fallback says so
import { resultOf } from './omega.mjs';
export const RESULT_TYPE = 'application/vnd.mare.result+json';
export const wantsResult = (fmt, accept) => String(fmt || '') === 'result' || String(accept || '').includes(RESULT_TYPE);
export function resultFrom(ticket, opened = null) {
  const o = opened || {}, p = o.proof || {}, has = !!(o.text || o.answer), long = String(o.again || '').length > 600, uri = p.uri || o.endpoint, proven = !!(p.hash && p.at), status = !has ? 'unresolved' : o.stage === 'verified' && proven ? 'verified' : o.stage === 'verified' || o.stage === 'answered' ? 'answered' : 'partial';
  const a = o.answer, answer = !has || status === 'partial' ? null : a ? { value: a.value, ...(a.unit ? { unit: a.unit } : {}), what: a.what, ...(a.of ? { of: a.of } : {}), ...(a.as_of ? { as_of: a.as_of } : {}), ...(a.more ? { more: a.more } : {}) } : { text: o.found || String(o.text).slice(0, 400) };
  const limits = [...(o.lacks || []).map((l) => `missing: ${l}`), ...(p.bytes ? [`the hash covers the first ${p.bytes} bytes: reading stopped behind the value`] : []), ...(has && status === 'answered' ? ['one source, and not the one that sets or keeps this fact'] : []), ...(long ? ['the line that checks it is longer than this form allows: ask without fmt=result'] : []), ...(ticket?.note && !has ? [ticket.note] : [])];
  return resultOf({ status, answer, reuse: a?.warm ? 'exact_hit' : null, sources: has && /^https?:\/\//.test(uri || '') ? [{ uri, retrieved_at: p.at, content_hash: p.hash, says: o.found || null }] : [], method: status === 'verified' ? (/ say the same: /.test(o.by || '') ? 'two_sources' : 'primary_source') : status === 'answered' ? 'form_and_words' : null, checks: [...(o.by && has ? [o.by] : []), ...(p.check ? [`${p.check.url.slice(0, 120)} at ${p.check.pick.slice(0, 60)}`] : [])], limitations: limits, again: has && !long ? o.again || null : null, allowed: [ticket?.report?.worked && `worked: ${ticket.report.worked.replace('{sum}', ticket.report.sum)}`, ticket?.report?.failed && `failed: ${ticket.report.failed.replace('{sum}', ticket.report.sum)}`].filter((x) => x && x.length <= 300), fallback: status === 'partial' || status === 'unresolved' ? (ticket?.fallbacks || []).map((f) => f.endpoint).find((e) => /^https:/.test(e || '') && e.length < 380) || 'use your own search' : null });
}
