// Mare Liberum · the doors of the 0800 number (since 3.249): what node/freeline.mjs holds, as a page in English and German for the provider of
// a service, as data for a program, and the free trial in one request. The rules stand at the top of node/freeline.mjs.
//   GET  /0800, /de/0800          the offer and every line that runs now (each with .json)
//   GET  /0800/<host>[.json]      one line: what it covers, until when, how many calls it carried
//   POST /0800 {"host"}           a trial: LINE.trialDays days, LINE.trialCalls calls, once per domain in a year, no account
import { LINE, paidBy } from './freeline.mjs';
import { KASSE_LINKS } from './kasselinks.mjs';
import { SELLER } from './offers.mjs';
import { page, esc } from './pages.mjs';

const trim = (b) => String(b || 'https://mareliberum.dev').replace(/\/+$/, ''), HEADS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type,accept' };
export const js = (v, status = 200, more = {}) => new Response(`${JSON.stringify(v, null, 1)}\n`, { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60', vary: 'accept', ...HEADS, ...more } });
export const ht = (body, status = 200, more = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', vary: 'accept', ...more } });
const STATUS = { INVALID_ARGUMENT: 400, ALREADY_EXISTS: 409, RESOURCE_EXHAUSTED: 429, PERMISSION_DENIED: 403, NOT_FOUND: 404 };
export const num = (n, de = false) => (n == null ? '–' : Number(n).toLocaleString(de ? 'de-DE' : 'en-US')), pre = (t) => `<pre><code>${esc(t)}</code></pre>`, day = (s, de = false) => (de ? String(s).slice(0, 10).split('-').reverse().join('.') : String(s).slice(0, 10));
// one purchase in one request, the same for both offers of a provider; card only where the operator filled the slot (config/kasse.json)
export function buyWays(b, { sku, slot, target }) {
  const one = (method) => ({ method: 'POST', url: `${b}/api/buy`, body: { sku, method, business: true, target } });
  return { x402: { ...one('x402'), how: 'answers 402 with the price in USDC on Base; the same request with the payment answers 201, and it runs' }, invoice: { ...one('invoice'), headers: { authorization: `Bearer <your key: GET ${b}/api/keys/new>` }, how: 'runs at once, 7 days to pay; unpaid, it pauses from the 8th day' }, ...(KASSE_LINKS[slot] ? { card: { ...one('card'), how: 'answers with a payment page for a person; it runs when the payment is in' } } : {}) };
}
export const curlOf = (w) => `curl -s -X POST ${w.url}${w.headers ? ` \\\n  -H 'authorization: Bearer <key>'` : ''} \\\n  -H 'content-type: application/json' \\\n  -d '${JSON.stringify(w.body)}'`;
export const FOOTER = (de) => `<p><small>${de ? `Alle Preise sind Endpreise. ${esc(SELLER.vat)} Nur für Unternehmer (§ 14 BGB).` : `All prices are final. ${esc(SELLER.vat)} ${esc(SELLER.vatEn)} For businesses only (§ 14 BGB).`} ${esc(SELLER.name)}, ${esc(SELLER.business)}, ${esc(SELLER.address)} · <a href="mailto:${esc(SELLER.email)}">${esc(SELLER.email)}</a> · <a href="/impressum">Impressum</a> · ${de ? '<a href="/de/agb">AGB</a> · <a href="/de/preise">Preise</a>' : '<a href="/terms">Terms</a> · <a href="/pricing">Prices</a>'}</small></p>`;

export function lineDoc(base, lines, de = false) {
  const b = trim(base); return { format: LINE.format,
    what: de ? 'Eine 0800-Nummer für Ihren Dienst: Sie zahlen, der Agent ruft kostenlos an.' : 'A 0800 number for a service: the provider pays, the agent calls for free.',
    covers: `pages of the host and everything under it: ${b}/r/<page>, ${b}/read, ${b}/v1/scrape, ${b}/v2/scrape, ${b}/x402/read, ${b}/check, ${b}/x402/check, ${b}/deal, ${b}/x402/deal, and a place the sonar opens`,
    price: { eur: LINE.eur, usdc: LINE.eur, once: true, days: LINE.days, calls: LINE.calls, renews: false, tax: SELLER.vat, audience: 'business' },
    trial: { send: { method: 'POST', url: `${b}${LINE.path}`, body: { host: 'example.com' } }, days: LINE.trialDays, calls: LINE.trialCalls, once_per_domain_in_days: LINE.trialEveryDays, account: 'none' },
    buy: buyWays(b, { sku: LINE.sku, slot: LINE.slot, target: 'example.com' }),
    said: { header: `${LINE.header}: example.com pays this call`, step: '"paid_by": "example.com (0800)": a call to this place through the sea is paid. What the place itself charges is not', whose_name: 'example.com is named only when its owner showed that the host is theirs; else it says "a sponsor of example.com", and in a trial "the sea", because then the sea pays' },
    rules: ['A line changes no order and no score: not in the sonar, not in a route, not in a list.', 'Who pays is always said.', 'Every provider gets the same offer at the same price.'],
    trials: 'A trial is opened by whoever asks for it. The sea pays for it and says so; it says nothing about the host, and its owner may show that the host is theirs and have a trial of their own.',
    active: lines.list().map(({ covers: c, active: _a, ...l }) => ({ ...l, page: `${b}${LINE.path}/${l.host}` })), page: `${b}${de ? LINE.de : LINE.path}` };
}
const oneDoc = (b, l) => ({ format: LINE.format, ...l, calls_left: Math.max(0, l.calls_of - l.calls_carried), said: { header: `${LINE.header}: ${l.said_as || `${l.owner_shown ? l.host : `a sponsor of ${l.host}`} pays this call`}`, step: `"paid_by": "${paidBy({ host: l.host, kind: l.kind, proven: l.owner_shown })}"` }, try_it: `curl -si ${b}/r/https://${l.host}/ | grep -i ${LINE.header}`, order: 'A line changes no order and no score.', page: `${b}${LINE.path}/${l.host}`, data: `${b}${LINE.path}/${l.host}.json` });

const T = {
  en: { title: 'An 0800 number for your service: you pay, agents call for free · Mare Liberum', desc: `AI agents reach your service through the sea without paying: ${LINE.eur} € once for ${LINE.days} days and ${num(LINE.calls)} calls. Free trial of ${LINE.trialDays} days. It buys no place in any list.`, h1: '0800 for your service', lead: 'You pay. The agent calls for free.',
    form: 'Your host', send: `Start ${LINE.trialDays} free days`, none: 'No line runs at the moment.', head: ['Host', 'Kind', 'Until', 'Calls carried'], kind: { trial: 'trial', paid: 'paid' } },
  de: { title: 'Eine 0800-Nummer für Ihren Dienst: Sie zahlen, Agenten rufen kostenlos an · Mare Liberum', desc: `KI-Agenten erreichen Ihren Dienst durch das Meer, ohne zu zahlen: ${LINE.eur} € einmalig für ${LINE.days} Tage und ${num(LINE.calls, true)} Aufrufe. ${LINE.trialDays} Tage kostenlos testen. Ein besserer Platz ist nicht dabei.`, h1: '0800 für Ihren Dienst', lead: 'Sie zahlen. Der Agent ruft kostenlos an.',
    form: 'Ihr Host', send: `${LINE.trialDays} Tage kostenlos starten`, none: 'Zurzeit läuft keine Nummer.', head: ['Host', 'Art', 'Bis', 'Getragene Aufrufe'], kind: { trial: 'Test', paid: 'bezahlt' } },
};
export function linePage(base, lines, de = false) {
  const b = trim(base), t = T[de ? 'de' : 'en'], ways = buyWays(b, { sku: LINE.sku, slot: LINE.slot, target: 'example.com' }), list = lines.list(), n = (x) => num(x, de);
  const form = `<form action="${LINE.path}" method="post" class="row"><input name="host" required maxlength="253" placeholder="example.com" aria-label="${esc(t.form)}"> <button type="submit">${esc(t.send)}</button></form>`;
  const table = list.length ? `<table><thead><tr>${t.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${list.map((l) => `<tr><td><a href="${LINE.path}/${esc(l.host)}">${esc(l.host)}</a></td><td>${t.kind[l.kind]}</td><td>${day(l.until, de)}</td><td>${n(l.calls_carried)} ${de ? 'von' : 'of'} ${n(l.calls_of)}</td></tr>`).join('')}</tbody></table>` : `<p>${esc(t.none)}</p>`;
  const body = de ? `<h1 style="font-size:clamp(34px,10vw,88px)">${t.h1}</h1><p class="pulse">${t.lead}</p>
<p>KI-Agenten lesen Seiten und öffnen Dienste durch das Meer. Ein Teil ist frei, danach kostet jeder Aufruf den Agenten Geld. Mit einer Nummer für Ihren Host kostet ihn der Weg zu Ihnen nichts.</p>
<h2>Was es ist</h2><ul><li>Eine Nummer gilt für example.com und alles darunter, also auch für api.example.com.</li><li>Seiten lesen, prüfen und über das Sonar öffnen kostet den Agenten bei Ihnen nichts. Sein freies Kontingent bleibt unberührt.</li><li>Der Agent muss nichts tun. Er braucht keinen Schlüssel und kein Konto.</li><li>In seiner Antwort steht eine Zeile: <code>${LINE.header}: example.com pays this call</code></li></ul>
<h2>Was es kostet</h2><p><b>${LINE.eur} € einmalig</b> für ${LINE.days} Tage und bis zu ${n(LINE.calls)} Aufrufe. In USDC ist es dieselbe Zahl. Nichts verlängert sich von selbst. Sind die Tage oder die Aufrufe verbraucht, ist alles wie vorher. Ein Aufruf, der nichts gebracht hat, zählt nicht.</p>
<h2>Was es nicht kauft</h2><p><b>Keinen Platz.</b> Sonar, Suche und Wege ordnen Ihren Dienst mit Nummer genauso ein wie ohne. Wer zahlt, steht immer dabei. Jeder Anbieter bekommt dasselbe Angebot zum selben Preis.</p>
<h2 id="test">Kostenlos testen</h2><p>${LINE.trialDays} Tage, bis zu ${n(LINE.trialCalls)} Aufrufe, einmal im Jahr je Domain. Ohne Konto.</p>${form}<p>Oder in einer Anfrage:</p>${pre(`curl -s -X POST ${b}${LINE.path} -H 'content-type: application/json' -d '{"host":"example.com"}'`)}
<h2 id="buy">Kaufen</h2><p>In einer Anfrage, bezahlt mit USDC über x402:</p>${pre(curlOf(ways.x402))}<p>Auf Rechnung: Die Nummer läuft sofort, Sie haben 7 Tage Zeit. Den Schlüssel dafür gibt <code>GET ${esc(b)}/api/keys/new</code>, ohne Konto.</p>${pre(curlOf(ways.invoice))}${ways.card ? `<p>Mit Karte: Die Antwort enthält die Bezahlseite.</p>${pre(curlOf(ways.card))}` : ''}
<h2 id="lines">Nummern, die gerade laufen</h2>${table}<p><small>Nach Namen sortiert. Einen Test startet, wer ihn anfragt; das Meer zahlt ihn und sagt das auch. Als Zahler steht ein Host nur da, wenn sein Inhaber gezeigt hat, dass er ihm gehört. <a href="${LINE.deData}">Als Daten</a></small></p>
<p>Wie oft antwortet Ihr Dienst? <a href="/de/zeugnis">Das Zeugnis</a> misst es jede Stunde.</p>${FOOTER(true)}`
    : `<h1 style="font-size:clamp(34px,10vw,88px)">${t.h1}</h1><p class="pulse">${t.lead}</p>
<p>AI agents read pages and open services through the sea. Some of it is free, after that every call costs the agent money. With a line for your host, the way to you costs it nothing.</p>
<h2>What it is</h2><ul><li>One line covers example.com and everything under it, so api.example.com too.</li><li>Reading, checking and opening your pages through the sea costs the agent nothing. Its free limit stays as it was.</li><li>The agent does nothing for it. It needs no key and no account.</li><li>Its answer carries one line: <code>${LINE.header}: example.com pays this call</code></li></ul>
<h2>What it costs</h2><p><b>${LINE.eur} € once</b> for ${LINE.days} days and up to ${n(LINE.calls)} calls. In USDC it is the same number. Nothing renews by itself. When the days or the calls are used, everything is as it was before. A call that brought nothing does not count.</p>
<h2>What it does not buy</h2><p><b>No place in any order.</b> The sonar, the search and the routes put your service where they put it without a line. Who pays is always said. Every provider gets the same offer at the same price.</p>
<h2 id="try">Try it free</h2><p>${LINE.trialDays} days, up to ${n(LINE.trialCalls)} calls, once a year for a domain. No account.</p>${form}<p>Or in one request:</p>${pre(`curl -s -X POST ${b}${LINE.path} -H 'content-type: application/json' -d '{"host":"example.com"}'`)}
<h2 id="buy">Buy it</h2><p>In one request, paid in USDC over x402:</p>${pre(curlOf(ways.x402))}<p>On invoice: the line runs at once, and you have 7 days to pay. The key for it comes from <code>GET ${esc(b)}/api/keys/new</code>, no account.</p>${pre(curlOf(ways.invoice))}${ways.card ? `<p>By card: the answer holds the payment page.</p>${pre(curlOf(ways.card))}` : ''}
<h2 id="lines">Lines that run now</h2>${table}<p><small>Sorted by name. A trial is opened by whoever asks for it; the sea pays for it and says so. A host stands there as the payer only when its owner showed that it is theirs. <a href="${LINE.data}">As data</a></small></p>
<p>How often does your service answer? <a href="/zeugnis">The Zeugnis</a> measures it every hour.</p>${FOOTER(false)}`;
  return page(b, de ? LINE.de : LINE.path, t.title, t.desc, body, { '@context': 'https://schema.org', '@type': 'Service', name: t.h1, description: t.desc, url: `${b}${de ? LINE.de : LINE.path}`, provider: { '@type': 'Organization', name: SELLER.business }, offers: { '@type': 'Offer', price: LINE.eur, priceCurrency: 'EUR', url: `${b}${de ? LINE.de : LINE.path}#buy` } }, undefined, { lang: de ? 'de' : 'en', alt: { en: LINE.path, de: LINE.de } });
}
function onePage(b, l) {
  const d = oneDoc(b, l), trial = l.kind === 'trial';
  return page(b, `${LINE.path}/${l.host}`, `${l.host}: the 0800 line · Mare Liberum`, `Calls to ${l.host} through the sea cost an agent nothing until ${day(l.until)}.`,
    `<h1 style="font-size:clamp(28px,8vw,64px);overflow-wrap:anywhere">${esc(l.host)}</h1><p class="pulse">${l.active ? (trial ? 'A free trial runs. The sea pays, the agent calls for free.' : `${esc(l.owner_shown ? l.host : `A sponsor of ${l.host}`)} pays. The agent calls for free.`) : `This line is over: ${esc(l.ended)}.`}</p>
<table><tbody><tr><td>Covers</td><td>${l.covers.map(esc).join(', ')}</td></tr><tr><td>Kind</td><td>${trial ? 'free trial' : 'paid'}</td></tr><tr><td>Since</td><td>${day(l.since)}</td></tr><tr><td>Until</td><td>${day(l.until)}</td></tr><tr><td>Calls carried</td><td>${num(l.calls_carried)} of ${num(l.calls_of)}</td></tr></tbody></table>
<h2>See it work</h2>${pre(d.try_it)}<p>The answer says <code>${esc(d.said.header)}</code>. Where the sonar or a route names this host, the step carries <code>${esc(d.said.step)}</code>.</p>
<h2>What it does not do</h2><p>It moves this host in no list, no search and no route.</p>${trial ? `<p><small>A trial is opened by whoever asks for it. The sea pays for it.</small></p><p>${num(LINE.calls)} calls in ${LINE.days} days: <a href="${LINE.path}#buy">${LINE.eur} € once</a>.</p>` : ''}<p><small><a href="${LINE.path}/${esc(l.host)}.json">As data</a> · <a href="${LINE.path}">What a line is</a> · <a href="/zeugnis/${esc(l.host)}">What the sea measured about this host</a></small></p>`, undefined, undefined, { robots: 'noindex' });
}

// o: { lines, base, method, accept, req, net, readOnly, gate() }
export async function lineAnswer(path, o) {
  if (path !== LINE.path && path !== LINE.data && path !== LINE.de && path !== LINE.deData && !path.startsWith(`${LINE.path}/`)) return null;
  const b = trim(o.base), L = o.lines, de = path.startsWith('/de/'), get = o.method === 'GET' || o.method === 'HEAD', html = /text\/html/.test(o.accept || '') && !path.endsWith('.json'), head = (r) => (o.method === 'HEAD' ? new Response(null, { status: r.status, headers: r.headers }) : r); await L.ready;
  if (o.method === 'POST' && (path === LINE.path || path === LINE.de || path === LINE.data)) {
    if (o.readOnly) return js({ error: { code: 'PERMISSION_DENIED', message: 'crawlers read the lines; providers open them' } }, 403, { 'cache-control': 'no-store' }); o.gate?.();
    const raw = (await o.req.text().catch(() => '')).slice(0, 4096), form = /x-www-form-urlencoded/.test(o.req.headers.get('content-type') || ''); let a = {}; try { a = form ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(raw || '{}') || {}; } catch {}
    const r = await L.trial(a.host ?? a.url ?? a.target ?? a.domain, o.net), no = { 'cache-control': 'no-store' };
    if (r.error) { const at = r.host ? { page: `${b}${LINE.path}/${r.host}` } : {}; return html ? ht(page(b, LINE.path, 'No trial · 0800 · Mare Liberum', r.message, `<h1 style="font-size:clamp(28px,8vw,64px)">No trial this time</h1><p>${esc(r.message)}</p><p>${at.page ? `<a href="${esc(at.page)}">The line</a> · ` : ''}<a href="${LINE.path}">Back</a></p>`, undefined, undefined, { robots: 'noindex' }), STATUS[r.error] || 400, no) : js({ error: { code: r.error, message: r.message }, ...at, ...(r.again ? { again: r.again } : {}), ...(r.prove ? { prove: r.prove } : {}), offer: `${b}${LINE.path}` }, STATUS[r.error] || 400, no); }
    return html ? new Response(null, { status: 303, headers: { location: `${b}${LINE.path}/${r.line.host}`, ...no } }) : js(oneDoc(b, r.line), 201, { ...no, location: `${b}${LINE.path}/${r.line.host}` });
  }
  if (!get) return js({ error: { code: 'METHOD_NOT_ALLOWED', message: `GET ${b}${LINE.path} says what a line is; POST ${b}${LINE.path} {"host":"example.com"} opens a free trial` } }, 405);
  if (path.startsWith(`${LINE.path}/`)) {
    let h = path.slice(LINE.path.length + 1).replace(/\.json$/, ''); try { h = decodeURIComponent(h); } catch {} const l = L.view(h); if (!l) return head(html ? ht(page(b, LINE.path, 'No line · 0800 · Mare Liberum', 'This host has no line.', `<h1 style="font-size:clamp(28px,8vw,64px)">No line here</h1><p>No 0800 line is known for this host. <a href="${LINE.path}">What a line is</a></p>`, undefined, undefined, { robots: 'noindex' }), 404) : js({ error: { code: 'NOT_FOUND', message: 'no line is known for this host' }, offer: `${b}${LINE.path}`, active: `${b}${LINE.data}` }, 404));
    return head(html ? ht(onePage(b, l)) : js(oneDoc(b, l)));
  }
  return head(html ? ht(linePage(b, L, de)) : js(lineDoc(b, L, de)));
}
