// Mare Liberum · the doors of the Zeugnis (since 3.249): what node/zeugnis.mjs measured, as pages, as data and as a badge.
//   GET /zeugnis, /de/zeugnis             the offer for a provider and every address that is opened once an hour (each with .json)
//   GET /zeugnis/<host>[.json|.svg]       free for everyone and every host: what the sea has measured there, with the number of tries
import { CERT } from './zeugnis.mjs';
import { ODDS } from './sonarodds.mjs';
import { SELLER } from './offers.mjs';
import { page, esc } from './pages.mjs';
import { js, ht, num, pre, day, buyWays, curlOf, FOOTER } from './freelinedoor.mjs';

const trim = (b) => String(b || 'https://mareliberum.dev').replace(/\/+$/, ''), pct = (x, de = false) => (x == null ? '–' : `${(Math.floor(x * 1000) / 10).toLocaleString(de ? 'de-DE' : 'en-US')} %`);
// the words of the badge: the hourly openings where there is a day of them, else the sea's own use, else that there is too little
export function badgeWords(d) { const h = d.hourly.filter((x) => x.active && x.probes >= 24).sort((a, b) => a.uptime - b.uptime)[0], m = d.from_the_seas_own_use; return h ? `up ${pct(h.uptime)} of ${num(h.probes)} hours` : m.note ? m.note : `answered ${num(m.answered)} of ${num(m.tries)}`; }

export function certDoc(base, certs, de = false) {
  const b = trim(base); return { format: CERT.format,
    what: de ? 'Ein Zeugnis für Ihren Dienst: gemessen, nicht versprochen.' : 'A certificate for a service: measured, not promised.',
    free: { what: `for every host: how often the sonar opened a place there and how often it held the answer, and the last opening by the sea. Below ${ODDS.from} tries: "not enough tries yet"`, page: `${b}${CERT.path}/<host>`, data: `${b}${CERT.path}/<host>.json`, badge: `${b}${CERT.path}/<host>.svg` },
    paid: { what: `one public https address, opened once an hour for ${CERT.days} days: uptime, median and slowest time to the answer, the last failures with their reason, the one repair that helps most. Bad results are shown too`, how: `GET with the user agent ${CERT.token}, robots.txt asked first, ${CERT.ms / 1000} seconds and ${CERT.bytes / 1024} KB at most, the answer is not kept` },
    price: { eur: CERT.eur, usdc: CERT.eur, once: true, days: CERT.days, renews: false, tax: SELLER.vat, audience: 'business' }, buy: buyWays(b, { sku: CERT.sku, slot: CERT.slot, target: 'https://api.example.com/health' }),
    rules: ['Payment changes no result, no odds and no place in any list: the hourly openings are kept apart from what the sonar measured.', 'What was bought is the measuring, never the mark.', 'Every provider gets the same offer at the same price.'],
    active: certs.list().map((x) => ({ ...x, page: `${b}${CERT.path}/${x.host}` })), page: `${b}${de ? CERT.de : CERT.path}` };
}
const T = {
  en: { title: 'A certificate for your service, measured every hour · Mare Liberum', desc: `How often your service answers and how fast, opened once an hour for ${CERT.days} days: ${CERT.eur} € once. What the sea measured by itself is free to read for every host.`, h1: 'Zeugnis', lead: 'Measured, not promised.', none: 'No address is opened every hour at the moment.', head: ['Address', 'Until', 'Hours measured', 'Uptime'] },
  de: { title: 'Ein Zeugnis für Ihren Dienst, jede Stunde gemessen · Mare Liberum', desc: `Wie oft und wie schnell Ihr Dienst antwortet, ${CERT.days} Tage lang jede Stunde geöffnet: ${CERT.eur} € einmalig. Was das Meer von sich aus gemessen hat, kann jeder kostenlos lesen.`, h1: 'Zeugnis', lead: 'Gemessen, nicht versprochen.', none: 'Zurzeit wird keine Adresse stündlich geöffnet.', head: ['Adresse', 'Bis', 'Gemessene Stunden', 'Erreichbar'] },
};
export function certPage(base, certs, de = false) {
  const b = trim(base), t = T[de ? 'de' : 'en'], ways = buyWays(b, { sku: CERT.sku, slot: CERT.slot, target: 'https://api.example.com/health' }), list = certs.list();
  const form = `<form action="${CERT.path}" method="get" class="row"><input name="host" required maxlength="253" placeholder="example.com" aria-label="Host"> <button type="submit">${de ? 'Zeugnis ansehen' : 'Show the Zeugnis'}</button></form>`;
  const table = list.length ? `<table><thead><tr>${t.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${list.map((x) => `<tr><td><a href="${CERT.path}/${esc(x.host)}">${esc(x.address)}</a></td><td>${day(x.until, de)}</td><td>${num(x.probes, de)}</td><td>${pct(x.uptime, de)}</td></tr>`).join('')}</tbody></table>` : `<p>${esc(t.none)}</p>`;
  const body = de ? `<h1 style="font-size:clamp(34px,10vw,88px)">${t.h1}</h1><p class="pulse">${t.lead}</p>
<p>Agenten wählen Dienste danach aus, ob sie antworten. Ein Zeugnis sagt, was gemessen wurde und wie oft.</p>
<h2>Kostenlos, für jeden Host</h2><p>Was das Meer bei seiner eigenen Arbeit gemessen hat: wie oft das Sonar einen Ort dort geöffnet hat und wie oft er die Antwort enthielt. Immer mit der Zahl der Versuche. Unter ${ODDS.from} Versuchen steht dort: noch zu wenige Versuche.</p>${form}
<h2>Bezahlt, jede Stunde</h2><ul><li>Sie nennen eine öffentliche Adresse Ihres Dienstes.</li><li>Das Meer öffnet sie ${CERT.days} Tage lang einmal in der Stunde.</li><li>Sie sehen, wie oft sie antwortet, die mittlere und die langsamste Zeit und die letzten Fehler mit ihrem Grund.</li><li>Dazu die eine Reparatur, die am meisten hilft.</li></ul><p>Wir öffnen mit unserem Namen (<code>${CERT.token}</code>), halten uns an Ihre robots.txt und warten höchstens ${CERT.ms / 1000} Sekunden. Was Ihre Adresse antwortet, bewahren wir nicht auf.</p>
<h2>Was es kostet</h2><p><b>${CERT.eur} € einmalig</b> für ${CERT.days} Tage und eine Adresse. In USDC ist es dieselbe Zahl. Nichts verlängert sich von selbst.</p>
<h2>Was es nicht kauft</h2><p><b>Kein gutes Ergebnis und keinen Platz.</b> Schlechte Werte stehen genauso da. Die bezahlten Messungen ändern weder die Quote des Sonars noch eine Reihenfolge.</p>
<h2 id="buy">Kaufen</h2><p>In einer Anfrage, bezahlt mit USDC über x402. Das erste Ergebnis steht nach etwa einer Minute da.</p>${pre(curlOf(ways.x402))}<p>Auf Rechnung: Die Messung beginnt sofort, Sie haben 7 Tage Zeit. Den Schlüssel dafür gibt <code>GET ${esc(b)}/api/keys/new</code>, ohne Konto.</p>${pre(curlOf(ways.invoice))}${ways.card ? `<p>Mit Karte: Die Antwort enthält die Bezahlseite.</p>${pre(curlOf(ways.card))}` : ''}
<h2 id="list">Adressen, die stündlich geöffnet werden</h2>${table}<p><small>Nach Namen sortiert. <a href="${CERT.deData}">Als Daten</a></small></p><p>Agenten sollen Sie kostenlos erreichen? <a href="/de/0800">Die 0800-Nummer</a>.</p>${FOOTER(true)}`
    : `<h1 style="font-size:clamp(34px,10vw,88px)">${t.h1}</h1><p class="pulse">${t.lead}</p>
<p>Agents choose a service by whether it answers. A Zeugnis, German for certificate, says what was measured and how often.</p>
<h2>Free, for every host</h2><p>What the sea measured in its own work: how often the sonar opened a place there and how often it held the answer. Always with the number of tries. Below ${ODDS.from} tries it says: not enough tries yet.</p>${form}
<h2>Paid, every hour</h2><ul><li>You name one public address of your service.</li><li>The sea opens it once an hour for ${CERT.days} days.</li><li>You see how often it answers, the median and the slowest time, and the last failures with their reason.</li><li>And the one repair that helps most.</li></ul><p>We open it under our own name (<code>${CERT.token}</code>), follow your robots.txt and wait ${CERT.ms / 1000} seconds at most. What your address answers is not kept.</p>
<h2>What it costs</h2><p><b>${CERT.eur} € once</b> for ${CERT.days} days and one address. In USDC it is the same number. Nothing renews by itself.</p>
<h2>What it does not buy</h2><p><b>No good result and no place.</b> Bad numbers stand there like good ones. The paid openings change neither the odds of the sonar nor any order.</p>
<h2 id="buy">Buy it</h2><p>In one request, paid in USDC over x402. The first result stands there after about a minute.</p>${pre(curlOf(ways.x402))}<p>On invoice: the measuring begins at once, and you have 7 days to pay. The key for it comes from <code>GET ${esc(b)}/api/keys/new</code>, no account.</p>${pre(curlOf(ways.invoice))}${ways.card ? `<p>By card: the answer holds the payment page.</p>${pre(curlOf(ways.card))}` : ''}
<h2 id="list">Addresses opened every hour</h2>${table}<p><small>Sorted by name. <a href="${CERT.data}">As data</a></small></p><p>Should agents reach you for free? <a href="/0800">The 0800 number</a>.</p>${FOOTER(false)}`;
  return page(b, de ? CERT.de : CERT.path, t.title, t.desc, body, { '@context': 'https://schema.org', '@type': 'Service', name: t.h1, description: t.desc, url: `${b}${de ? CERT.de : CERT.path}`, provider: { '@type': 'Organization', name: SELLER.business }, offers: { '@type': 'Offer', price: CERT.eur, priceCurrency: 'EUR', url: `${b}${de ? CERT.de : CERT.path}#buy` } }, undefined, { lang: de ? 'de' : 'en', alt: { en: CERT.path, de: CERT.de } });
}
function hostPage(b, d) {
  const m = d.from_the_seas_own_use, l = d.last_opening_by_the_sea, hour = (s) => esc(String(s).slice(0, 16).replace('T', ' ')), row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  const one = (x) => `<h2 style="overflow-wrap:anywhere;text-transform:none;font-size:clamp(18px,4.5vw,32px)">${esc(x.address)}</h2><p>${x.active ? `Opened once an hour until ${day(x.until)}, ordered by a provider.` : `No longer opened since ${day(x.until)}.`} ${x.probes ? '' : 'The first opening is on its way.'}</p>${x.probes || x.kept_out_by_robots_txt ? `<table><tbody>${row('Answered', `${num(x.answered)} of ${num(x.probes)} openings (${pct(x.uptime)})`)}${row('Median time', x.median_ms == null ? '–' : `${num(x.median_ms)} ms`)}${row('Slowest', x.slowest ? `${num(x.slowest.ms)} ms, ${hour(x.slowest.at)} UTC` : '–')}${x.kept_out_by_robots_txt ? row('Kept out by robots.txt', `${num(x.kept_out_by_robots_txt)} times, in no count above`) : ''}${row('What helps most', esc(x.repair || '–'))}</tbody></table>${x.last_failures.length ? `<h3>Last failures</h3><ul>${x.last_failures.map((f) => `<li>${hour(f.hour)} UTC: ${esc(f.why)}</li>`).join('')}</ul>` : ''}<h3>Day by day</h3><table><thead><tr><th>Day (UTC)</th><th>Answered</th><th>Median</th></tr></thead><tbody>${x.by_day.map((y) => `<tr><td>${esc(y.day)}</td><td>${num(y.answered)} of ${num(y.probes)}</td><td>${y.median_ms == null ? '–' : `${num(y.median_ms)} ms`}</td></tr>`).join('')}</tbody></table>` : ''}`;
  return page(b, `${CERT.path}/${d.host}`, `${d.host}: what was measured · Zeugnis · Mare Liberum`, `What the sea has measured about ${d.host}, with the number of tries.`,
    `<h1 style="font-size:clamp(28px,8vw,64px);overflow-wrap:anywhere">${esc(d.host)}</h1><p class="pulse">${esc(badgeWords(d).replace(/^./, (c) => c.toUpperCase()))}.</p>
<h2>From the sea's own use</h2>${m.note ? `<p>${m.tries ? `The sonar opened a place here ${num(m.tries)} time${m.tries === 1 ? '' : 's'}.` : 'The sonar has not opened a place here yet.'} A rate is shown from ${m.needed} tries on.</p>` : `<table><tbody>${row('Opened by the sonar', `${num(m.tries)} times`)}${row('Something came back', `${num(m.opened)} times`)}${row('It held the answer', `${num(m.answered)} times (${pct(m.rate)}, at least ${pct(m.at_least)} with 95 % certainty)`)}</tbody></table>`}
<p>${l ? `Last opened by the sea itself on ${hour(l.at)} UTC: ${l.held ? 'it answered' : `it did not (${esc(l.why || 'no reason noted')})`}${l.ms ? `, ${num(l.ms)} ms` : ''}.` : 'The sea has not opened a door here by itself.'}</p>
${d.hourly.map(one).join('')}<h2>The badge</h2><p><img src="${CERT.path}/${esc(d.host)}.svg" alt="${esc(badgeWords(d))}"></p>${pre(`<a href="${b}${CERT.path}/${d.host}"><img src="${b}${CERT.path}/${d.host}.svg" alt="Zeugnis"></a>`)}
<p>Is this your service? <a href="${CERT.path}#buy">Have one address opened every hour</a>, ${CERT.eur} € once for ${CERT.days} days. It changes no number above and no place in any list.</p><p><small>Covers ${d.covers.map(esc).join(' and ')}. <a href="${CERT.path}/${esc(d.host)}.json">As data</a> · <a href="/sonar/stats.json">All odds of the sonar</a></small></p>`, undefined, undefined, { robots: 'noindex' });
}

// o: { certs, base, method, accept, params, badge(label, value) }
export async function certAnswer(path, o) {
  if (path !== CERT.path && path !== CERT.data && path !== CERT.de && path !== CERT.deData && !path.startsWith(`${CERT.path}/`)) return null;
  const b = trim(o.base), C = o.certs, de = path.startsWith('/de/'), html = /text\/html/.test(o.accept || '') && !path.endsWith('.json'), head = (r) => (o.method === 'HEAD' ? new Response(null, { status: r.status, headers: r.headers }) : r); await C.ready;
  if (o.method !== 'GET' && o.method !== 'HEAD') return js({ error: { code: 'METHOD_NOT_ALLOWED', message: `GET this address; it is bought at POST ${b}/api/buy {"sku":"${CERT.sku}","method":"x402","business":true,"target":"https://…"}` } }, 405);
  if (path.startsWith(`${CERT.path}/`)) {
    const m = /^(.*?)(\.json|\.svg)?$/.exec(path.slice(CERT.path.length + 1)); let h = m[1]; try { h = decodeURIComponent(h); } catch {} const d = await C.doc(h);
    if (!d) return head(html && !m[2] ? ht(page(b, CERT.path, 'Not a host · Zeugnis · Mare Liberum', 'This is not the public name of a service.', `<h1 style="font-size:clamp(28px,8vw,64px)">Not a host</h1><p>Name a public host, for example <a href="${CERT.path}/github.com">${CERT.path}/github.com</a>.</p>`, undefined, undefined, { robots: 'noindex' }), 400) : js({ error: { code: 'INVALID_ARGUMENT', message: `name a public host: ${b}${CERT.path}/example.com.json` } }, 400));
    if (m[2] === '.svg') return head(new Response(o.badge('Zeugnis', badgeWords(d)), { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=600', 'access-control-allow-origin': '*' } }));
    return head(html && !m[2] ? ht(hostPage(b, d)) : js({ ...d, badge: `${b}${CERT.path}/${d.host}.svg`, page: `${b}${CERT.path}/${d.host}`, apart: 'hourly: openings a provider paid for, kept apart from the sea\'s own use and from every order' }));
  }
  const asked = o.params.get('host'); if (asked && html) return new Response(null, { status: 303, headers: { location: `${b}${CERT.path}/${encodeURIComponent(asked.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').slice(0, 253))}`, 'cache-control': 'no-store' } });
  return head(html ? ht(certPage(b, C, de)) : js(certDoc(b, C, de)));
}
