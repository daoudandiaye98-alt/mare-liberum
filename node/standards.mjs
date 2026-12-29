// Mare Liberum · a question that names an RFC (since 3.283): "what does HTTP 402 mean in RFC 9110 section 15.5.3", "RFC 7519 exp claim", "is RFC 2616 obsolete". Until 3.282 the brain knew the door for it (/rfc/<n>) and
// did not open it itself: it answered with a list of results, or with a page about an error of the same number. Here the section is read and stands in the answer, in the RFC Editor's words with its own address.
//   rfcAsk(text)                    → { n, section, status, q } or null
//   rfcSay(ask, rfcs)               → { text, value, url, name, what, page: { url, title, text } } or null
// A leaf: rfcs is the reader of node/rfcdoor.mjs.
import { nearest } from './ourselves.mjs';

const NAMED = /\brfc[\s-]?0*([1-9]\d{0,4})\b/gi, SECTION = /(?:\bsections?|\bsec\.?|§|\babschnitt|\bappendix)\s*((?:[A-Z]\.)?\d{1,3}(?:\.\d{1,3}){0,6}|[A-Z](?![\w]))/i, STATUS = /\b(?:obsolet\w*|replace[sd]?|replacement|supersede[sd]?|successor|still (?:valid|current|in force)|outdated|up to date|newer|updated by|veraltet|ersetzt|abgelöst)\b/i;
export function rfcAsk(goal) {
  const t = String(goal ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').trim(); if (t.length < 6 || t.length > 260 || /\b(?:write|implement\w*|snippet|library|parser|package|generate|vergleiche|compare)\b/i.test(t)) return null; const ns = [...new Set([...t.matchAll(NAMED)].map((m) => Number(m[1])))]; if (ns.length !== 1) return null;
  const section = SECTION.exec(t)?.[1]?.toUpperCase() || null, status = !section && STATUS.test(t), q = t.replace(NAMED, ' ').replace(SECTION, ' ').replace(/[?!"`]+/g, ' ').replace(/\s+/g, ' ').trim(); return { n: ns[0], section, status, q };
}
const flat = (s) => String(s || '').replace(/[ \t]*\n(?!\s*\n)[ \t]*/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/\n\s*\n/g, '\n').trim(), STOP = new Set('what which does mean say says about the and for how with code status http that this from when are is was can must should may section'.split(' '));
export async function rfcSay(ask, rfcs) {
  if (!ask) return null; const a = await rfcs.answer(ask.n, { section: ask.section, q: ask.status ? '' : ask.q }).catch(() => null); if (!a || a.status !== 200) return null; const head = `RFC ${ask.n}${a.title ? ` (${a.title}${a.date ? `, ${a.date}` : ''})` : ''}`, url0 = `https://www.rfc-editor.org/rfc/rfc${ask.n}.html`, newer = a.obsoleted_by?.length ? `RFC ${ask.n} is replaced by ${a.obsoleted_by.map((x) => `RFC ${x}`).join(', ')}.` : '';
  if (ask.status) return a.note ? null : { text: newer ? `${head}: ${newer}` : `${head} is not replaced by a newer RFC.${a.updated_by?.length ? ` It is updated by ${a.updated_by.map((x) => `RFC ${x}`).join(', ')}.` : ''}`, value: a.obsoleted_by?.length ? a.obsoleted_by.map((x) => `RFC ${x}`).join(', ') : 'not replaced', url: `https://www.rfc-editor.org/info/rfc${ask.n}`, name: 'RFC Editor', what: `what replaces RFC ${ask.n}` };
  if (!a.found) return ask.q || ask.section ? null : { text: `${head}. ${newer} Sections: ${(a.sections || []).slice(0, 14).join(' · ')}`, value: a.title || null, url: url0, name: 'RFC Editor', what: `RFC ${ask.n}` };
  const body = flat(a.text), words = (ask.q.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !STOP.has(w)), start = body.length <= 700 ? body : body.slice(0, 600).replace(/\s+\S*$/, ' …'), said = (x) => !words.length || words.some((w) => x.toLowerCase().includes(w)); // a section says first what it is about; an example stands at its end
  const cut = said(start) || ask.section ? start : nearest(body, words, 600) || start;
  return { text: `RFC ${ask.n}, Section ${a.section} (${a.heading}): ${cut}${newer ? ` ${newer}` : ''}`, value: `${a.heading}`, url: a.source, name: 'RFC Editor', what: `RFC ${ask.n}, Section ${a.section}`, page: { url: a.source, title: `RFC ${ask.n}${a.title ? `: ${a.title}` : ''}, Section ${a.section}: ${a.heading}`, text: `${a.section}. ${a.heading}\n\n${a.text}` } };
}
