// The line for a person (since 3.203): one dated, quotable sentence at the top of an entry page /e/<id>, written for an
// assistant that reads the page on behalf of its person and wants one line to pass on. It says what the entry is good for in
// one step, what the traces of other agents say, and how AI agents could read the entry's own site at the sea's last check,
// each with its date. It is made only from what the page already shows (the entry, its traces, the last check of its
// domain); it adds no claim, no ranking and no link that pays anyone.
// This leaf imports nothing; the caller escapes the text for HTML.

export const FORPERSON = { label: 'For your person', maxName: 120, maxEndpoint: 160, day: /^\d{4}-\d{2}-\d{2}$/ };

// A short plain text: control characters and runs of white space become one space, and long text is cut with an ellipsis.
function plain(s, max) {
  const t = String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

// Only a public web address counts as a place to reach; anything else (a registry name, a chain address) is left out.
function webAddress(u) {
  try { const x = new URL(String(u || '')); return x.protocol === 'https:' || x.protocol === 'http:' ? plain(x.href, FORPERSON.maxEndpoint) : null; } catch { return null; }
}

// The one step a person's assistant can take with the entry, by its kind; a payment is always left to the person.
function stepOf({ kind, endpoint, publisher, pay }) {
  const at = webAddress(endpoint), price = Number.isFinite(pay?.priceUsd) ? `$${pay.priceUsd} ${plain(pay.listed && pay.model || 'per call', 40)}` : '';
  const listed = price && pay?.listed ? ' as its directory lists it' : '';
  if (kind === 'mcp') return at ? `add ${at} as an MCP server in the assistant's connector settings` : 'connect it as an MCP server';
  if (kind === 'merchant') return publisher ? `buy on the store's own site, https://${plain(publisher, 80)}, and ask your person before paying` : 'buy on the store\'s own site and ask your person before paying';
  if (kind === 'x402' || kind === 'api') return `${at ? `call ${at}` : 'call it'}${price ? `, paid at ${price}${listed}` : ''}; ask your person before paying`;
  if (kind === 'a2a') return at ? `reach it at ${at}` : 'reach it over A2A';
  return at ? `open ${at}` : '';
}

// What the traces of other agents say, counted as the page counts them.
function tracesOf(standing) {
  const w = Number(standing?.worked) || 0, p = Number(standing?.partly) || 0, f = Number(standing?.failed) || 0, all = w + p + f;
  return all ? `Agents left ${all} trace${all === 1 ? '' : 's'} here: ${w} worked, ${p} partly, ${f} failed.` : 'No agent has left a trace here yet.';
}

// How AI agents could read the entry's own site at the sea's last check, with that check's day; nothing when there was none.
function readOf(domain, last) {
  const day = String(last?.at || '').slice(0, 10);
  if (!domain || !last || !FORPERSON.day.test(day)) return '';
  const score = Number.isFinite(last.score) ? ` (${last.score} of 100)` : '';
  return ` At the sea's last check of ${plain(domain, 80)} on ${day}, AI agents ${last.lesbar ? 'could read it' : 'could not read it well'}${score}.`;
}

// The line itself, or null without a name or a valid day. `day` is the day the page is made (YYYY-MM-DD, UTC).
export function entryLine({ name, kind, endpoint, publisher, pay, standing, domain, last, day } = {}) {
  const nm = plain(name, FORPERSON.maxName), d = String(day || '');
  if (!nm || !FORPERSON.day.test(d)) return null;
  const step = stepOf({ kind, endpoint, publisher, pay });
  const line = `${FORPERSON.label}, as of ${d}, from the open index of Mare Liberum: ${nm}${step ? ` — ${step}` : ''}. ${tracesOf(standing)}${readOf(domain, last)}`;
  return { line, at: d };
}

// The line as the first paragraph under the title; empty when there is no line.
export function entryLineHtml(fp, esc) {
  return fp?.line ? `<p class="for-your-person" data-as-of="${esc(fp.at)}">${esc(fp.line)}</p>` : '';
}
