// Mare Liberum · the doors of the counting-house (since 3.250): /mandate, /de/budget, /statement, /quote. The rules stand in node/kontor.mjs.
import { KONTOR, DOORS, DOOR_MICRO, usd, quoteOf } from './kontor.mjs';
import { page, esc } from './pages.mjs';
import { READPAY } from './readpay.mjs';

// (since 3.256) which rails take exactly the unit of the list. A page past the free ones is one unit of a key's credit; at the wallet door the same
// pages are sold by the call, up to ten in one, so a quote of one unit "payable with x402" named a price that door never asked for
const EACH = ['entitlement', 'x402', 'pearls'], RAILS_OF = { read: ['entitlement'], pull: ['entitlement'] };
export const railsOf = (door) => RAILS_OF[door] || EACH;
const byCall = (door, units) => (door === 'read' ? { by_the_call: { rails: ['x402', 'pearls'], calls: Math.ceil(units / READPAY.pages), amount_micro: Math.ceil(units / READPAY.pages) * READPAY.micro, gives: `up to ${READPAY.pages} pages in one call`, door: `GET ${READPAY.path}?url=<page>` } } : {});

const H = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }, num = (n) => Number(n || 0).toLocaleString('en-US');
export const isKontor = (path) => path === KONTOR.door || path.startsWith(`${KONTOR.door}/`) || path === '/mandates' || path === '/de/budget' || path === '/budget' || path === KONTOR.statement || path === KONTOR.quote;
export const mandateDoc = (base, version = null) => ({
  what: 'A smaller key with a limit, cut from a key that holds credit: pocket money for an agent. Prepaid only, so there is nothing to owe.',
  cut: { method: 'POST', url: `${base}${KONTOR.door}`, headers: { authorization: 'Bearer <the key that holds the credit>', 'content-type': 'application/json' }, body: { label: 'research agent', doors: ['read', 'check'], cap_day_usd: 0.5, cap_total_usd: 5, days: 30 }, gives: '201 and the new key, shown once' },
  fields: { label: 'your own name for it, 60 characters', doors: `some of ${DOORS.join(', ')}; all when left out`, cap_call_usd: 'the most one call may cost', cap_day_usd: 'a UTC day (1 USD when no limit is named)', cap_month_usd: 'a UTC month', cap_total_usd: 'in its whole life', days: `1 to ${KONTOR.maxDays}, ${KONTOR.days} when left out` },
  list: { method: 'GET', url: `${base}${KONTOR.door}`, with: 'the first key: all its mandates · a small key: its own limits' }, end: { method: 'DELETE', url: `${base}${KONTOR.door}/<mandate_id>`, with: 'the first key', works: 'from the next call on' },
  statement: { method: 'GET', url: `${base}${KONTOR.statement}?month=YYYY-MM`, with: 'the first key', csv: '&fmt=csv' }, quote: { method: 'GET', url: `${base}${KONTOR.quote}?door=check&units=10`, gives: 'the most it will cost, before the work (mare.quote/1)' },
  ...(version ? { price_version: version } : {}), price_list_usd: Object.fromEntries(DOORS.map((d) => [d, usd(DOOR_MICRO[d])])),
  rules: ['No limit is passed, also when many agents call at once.', 'An answer that brought nothing gives the call back, to the credit and to the limit.', 'The same Idempotency-Key is answered again and taken once.', 'A small key cannot cut another, cannot buy and does not learn whose credit it spends.'],
  credit: `${base}/pricing`,
});
const T = {
  en: { path: '/mandate', title: 'Pocket money for your agent: a key with a limit · Mare Liberum', desc: 'Cut a smaller key from your credit: a limit per day, per month and in total, only for the doors you choose, ended with one click. Prepaid, so nothing can be owed.', h1: 'Pocket money for your agent', lead: 'You keep the key with the credit. Your agent gets a smaller one that stops at your limit.',
    how: ['Buy credit once, or use the key you have.', 'Choose the limit and the doors, and cut a smaller key.', 'Give the small key to your agent. End it whenever you like.'], key: 'Your key with credit', label: 'Name of the agent', day: 'Limit per day in USD', total: 'Limit in total in USD', days: 'Days', doors: 'What it may use', go: 'Cut the key', none: 'Send this form with a key that holds credit.', once: 'Shown once. Copy it now:', buy: 'No credit yet? See the prices', what: 'What it stands for', rules: 'What always holds', data: 'For agents' },
  de: { path: '/de/budget', title: 'Taschengeld für Ihren Agenten: ein Schlüssel mit Grenze · Mare Liberum', desc: 'Schneiden Sie aus Ihrem Guthaben einen kleineren Schlüssel: Grenze pro Tag, pro Monat und insgesamt, nur für die Türen Ihrer Wahl, jederzeit beendet. Vorausbezahlt, also ohne Schulden.', h1: 'Taschengeld für Ihren Agenten', lead: 'Der Schlüssel mit dem Guthaben bleibt bei Ihnen. Ihr Agent bekommt einen kleineren, der an Ihrer Grenze stehen bleibt.',
    how: ['Guthaben einmal kaufen oder den vorhandenen Schlüssel nehmen.', 'Grenze und Türen wählen, kleineren Schlüssel schneiden.', 'Den kleinen Schlüssel dem Agenten geben. Beenden geht jederzeit.'], key: 'Ihr Schlüssel mit Guthaben', label: 'Name des Agenten', day: 'Grenze pro Tag in USD', total: 'Grenze insgesamt in USD', days: 'Tage', doors: 'Was er nutzen darf', go: 'Schlüssel schneiden', none: 'Das Formular braucht einen Schlüssel mit Guthaben.', once: 'Wird nur einmal gezeigt. Jetzt kopieren:', buy: 'Noch kein Guthaben? Zu den Preisen', what: 'Was die Türen leisten', rules: 'Was immer gilt', data: 'Für Agenten' },
};
const DOOR_SAY = { en: { read: 'pages past the free ones', pull: 'watching a page', route: 'the best ways for a task', check: 'how agents see a website', deal: 'price checks', pack: 'one question to a whole site', answer: 'one fact with its source', claims: 'does the source say it?', seller: 'a paid service before you pay it', customers: 'ten simulated customers read a page', 'customers-ten': 'ten pages before the same ten', pick: 'which text wins', swarm: '25 agents test one page' }, de: { read: 'Seiten über dem Freikontingent', pull: 'eine Seite beobachten', route: 'die besten Wege zu einer Aufgabe', check: 'wie Agenten eine Website sehen', deal: 'Preisprüfungen', pack: 'eine Frage an eine ganze Website', answer: 'eine belegte Tatsache', claims: 'steht das wirklich in der Quelle?', seller: 'ein bezahlter Dienst, bevor man ihn bezahlt', customers: 'zehn simulierte Kunden lesen eine Seite', 'customers-ten': 'zehn Seiten vor denselben zehn', pick: 'welcher Text gewinnt', swarm: '25 Agenten testen eine Seite' } };
const RULES_DE = ['Keine Grenze wird überschritten, auch wenn viele Agenten zugleich rufen.', 'Bringt eine Antwort nichts, kommt der Aufruf zurück, ins Guthaben und in die Grenze.', 'Derselbe Idempotency-Key wird wieder beantwortet und nur einmal berechnet.', 'Ein kleiner Schlüssel kann keinen weiteren schneiden, nichts kaufen und erfährt nicht, wessen Guthaben er nutzt.'];
export function mandatePage(base, de = false) {
  const l = de ? 'de' : 'en', t = T[l], say = DOOR_SAY[l], d = mandateDoc(base);
  const body = `<h1>${esc(t.h1)}</h1><p class="lead">${esc(t.lead)}</p><ol>${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
<form id="cut" class="card"><p><label>${esc(t.key)}<br><input name="key" type="password" autocomplete="off" required pattern="mls_[A-Za-z0-9_\\-]{32}" placeholder="mls_…"></label></p>
<p><label>${esc(t.label)}<br><input name="label" maxlength="60" placeholder="${de ? 'Recherche-Agent' : 'research agent'}"></label></p>
<p><label>${esc(t.day)}<br><input name="day" inputmode="decimal" value="0.50"></label></p><p><label>${esc(t.total)}<br><input name="total" inputmode="decimal" value="5"></label></p><p><label>${esc(t.days)}<br><input name="days" inputmode="numeric" value="30"></label></p>
<fieldset><legend>${esc(t.doors)}</legend>${DOORS.map((x) => `<label><input type="checkbox" name="doors" value="${x}" checked> ${esc(say[x])} <small>(${usd(DOOR_MICRO[x])} USD)</small></label><br>`).join('')}</fieldset>
<p><button type="submit">${esc(t.go)}</button></p><p id="out" role="status">${esc(t.none)} <a href="/pricing">${esc(t.buy)}</a></p></form>
<h2>${esc(t.rules)}</h2><ul>${(de ? RULES_DE : d.rules).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.data)}</h2><pre><code>curl -X POST ${esc(base)}${KONTOR.door} -H "authorization: Bearer $KEY" -H "content-type: application/json" \\
  -d '{"label":"research agent","doors":["read","check"],"cap_day_usd":0.5,"cap_total_usd":5}'</code></pre><p><a href="${KONTOR.door}?fmt=json">${KONTOR.door}?fmt=json</a></p>
<script>document.getElementById('cut').addEventListener('submit',async function(e){e.preventDefault();var f=new FormData(this),o=document.getElementById('out');o.textContent='…';try{var r=await fetch('${KONTOR.door}',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+f.get('key')},body:JSON.stringify({label:f.get('label'),doors:f.getAll('doors'),cap_day_usd:f.get('day').replace(',','.'),cap_total_usd:f.get('total').replace(',','.'),days:Number(f.get('days'))||30})}),j=await r.json();if(!r.ok){o.textContent=(j.error&&j.error.message)||r.status;return}o.textContent=${JSON.stringify(`${t.once} `)};var c=document.createElement('code');c.textContent=j.key;o.appendChild(c);this.key.value=''}catch(x){o.textContent=String(x)}})</script>`;
  return page(base, t.path, t.title, t.desc, body, undefined, '/og.png', { lang: l });
}
const csv = (b) => ['id,at,door,usd,mandate,given_back', ...b.lines.map((l) => [l.id, l.at, l.door, usd(l.micro), l.mandate || '', l.back ? 'yes' : ''].join(','))].join('\n') + '\n';

// → a Response, or null when the path is not one of these. json(body, status, headers), key: { h } | { bad } | null, store: withMandates(…)
export async function kontorAnswer({ path, req, url, base, json, key, store, version, skuOf, html, table = null }) {
  if (!isKontor(path)) return null; const m = req.method, get = m === 'GET' || m === 'HEAD', fail = (status, code, message, more = {}) => json({ error: { code, message }, ...more }, status, H);
  if (path === KONTOR.quote) {
    if (!get && m !== 'POST') return fail(405, 'METHOD', 'GET or POST'); const door = url.searchParams.get('door'), sku = url.searchParams.get('sku'), units = Number(url.searchParams.get('units') || 1);
    if (!Number.isInteger(units) || units < 1 || units > 1_000_000) return fail(422, 'INVALID_ARGUMENT', 'units is a whole number from 1 to 1,000,000');
    if (door && DOORS.includes(door)) return json({ ...quoteOf({ door, units, micro: DOOR_MICRO[door], version, rails: railsOf(door) }), amount_usd: usd(DOOR_MICRO[door] * units), ...byCall(door, units) }, 200, H);
    const s = sku ? skuOf(sku) : null; if (s?.micro) return json({ ...quoteOf({ sku: s.id, units, micro: s.micro, version, rails: s.rails }), amount_usd: usd(s.micro * units), buy: { method: 'POST', url: `${base}/api/buy`, body: { sku: s.id } } }, 200, H);
    if (!door && !sku && table) return json(table(), 200, { 'cache-control': 'public, max-age=300' }); // (since 3.262) nothing named: the whole table
    return fail(422, 'INVALID_ARGUMENT', 'name a door or an offer priced in dollars', { doors: Object.fromEntries(DOORS.map((d) => [d, usd(DOOR_MICRO[d])])), offers: `${base}/prices.json`, example: `${base}${KONTOR.quote}?door=check&units=10` });
  }
  if (path === KONTOR.statement) {
    if (!get) return fail(405, 'METHOD', 'GET'); if (!key) return fail(401, 'KEY_REQUIRED', 'send the key that holds the credit: Authorization: Bearer <key>'); if (key.bad) return fail(401, 'BAD_KEY', key.bad);
    const d = await store.peek(key.h); if (!d) return fail(401, 'UNKNOWN_KEY', 'the sea does not know this key'); if (d.mandate) return fail(403, 'A_SMALL_KEY_SEES_ITSELF_ONLY', 'the account belongs to the key that holds the credit', { see: `${base}${KONTOR.door}` });
    const b = await store.statement(key.h, url.searchParams.get('month') || undefined); if (!b) return fail(422, 'INVALID_ARGUMENT', 'month is YYYY-MM'); if (url.searchParams.get('fmt') === 'csv') return new Response(csv(b), { status: 200, headers: { ...H, 'content-type': 'text/csv; charset=utf-8' } });
    const s = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { calls: v.calls, usd: usd(v.micro) }])), check = await store.agrees(key.h);
    return json({ price_version: version, what: 'what was taken from this key in one UTC month, at the price list; prepaid, so it is no bill', month: b.month, calls: b.calls, usd: usd(b.micro), given_back: b.back, by_door: s(b.doors), by_mandate: s(b.mandates), agrees_with_the_limits: check.ok, last_calls: b.lines.map((l) => ({ ...l, usd: usd(l.micro), micro: undefined })), csv: `${base}${KONTOR.statement}?month=${b.month}&fmt=csv` }, 200, H);
  }
  // /mandate
  const id = path.startsWith(`${KONTOR.door}/`) ? path.slice(KONTOR.door.length + 1) : null, de = path === '/de/budget';
  if (get && !key && !id) return html && url.searchParams.get('fmt') !== 'json' ? new Response(m === 'HEAD' ? null : mandatePage(base, de), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } }) : json(mandateDoc(base, version), 200, { 'cache-control': 'public, max-age=300' });
  if (!key) return fail(401, 'KEY_REQUIRED', 'send the key that holds the credit: Authorization: Bearer <key>', { how: mandateDoc(base).cut }); if (key.bad) return fail(401, 'BAD_KEY', key.bad);
  if (get) {
    const own = await store.mandates.own(key.h); if (own) return json({ ...own, left_usd: usd(own.left_micro), note: 'limits in millionths of a dollar' }, 200, H);
    const d = await store.peek(key.h); if (!d) return fail(401, 'UNKNOWN_KEY', 'the sea does not know this key'); const list = await store.mandates.list(key.h);
    return json({ credit: d.seat ? { state: d.seat.state, calls_left: d.seat.left, until: d.seat.until } : null, mandates: list.map((x) => ({ ...x, spent_today_usd: usd(x.used.day), spent_total_usd: usd(x.used.total) })), cut: mandateDoc(base).cut, statement: `${base}${KONTOR.statement}` }, 200, H);
  }
  let body = {}; if (m === 'POST') { const raw = await req.text(); if (raw.length > 4096) return fail(413, 'INVALID_ARGUMENT', 'the body is longer than 4,096 characters'); if (raw.trim()) try { body = JSON.parse(raw); } catch { return fail(400, 'INVALID_ARGUMENT', 'the body is no JSON'); } if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'INVALID_ARGUMENT', 'the body is a JSON object'); }
  if (id && (m === 'DELETE' || (m === 'POST' && body.end === true))) { const r = await store.mandates.end(key.h, id); return r.ok ? json({ ended: true, mandate: r.mandate }, 200, H) : fail(404, 'NOT_FOUND', 'this key has no mandate of that id'); }
  if (m !== 'POST' || id) return fail(405, 'METHOD', `POST ${KONTOR.door} cuts a key, DELETE ${KONTOR.door}/<id> ends one`);
  const r = await store.mandates.cut(key.h, body); if (r.refuse) return fail(r.refuse.status, r.refuse.code, r.refuse.message, r.refuse.status === 402 ? { credit: `${base}/pricing`, smallest: { method: 'POST', url: `${base}/api/buy`, body: { sku: 'micro_pack_1000', method: 'link' } } } : {});
  return json({ key: r.key, once: 'the key is shown this one time: the sea keeps only its hash', mandate: r.mandate, give: { header: 'authorization: Bearer <this key>', to: 'your agent' }, end: { method: 'DELETE', url: `${base}${KONTOR.door}/${r.mandate.mandate_id}`, with: 'the key that holds the credit' } }, 201, H);
}
