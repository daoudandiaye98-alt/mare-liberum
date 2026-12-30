// Proof of who runs a shop (since 3.260; node/imprint.mjs, vatAsk in node/exact.mjs).
//   numbers   the VAT numbers of 28 registers as people write them; what only looks like one is none
//   imprint   the firm with its legal form, never a person; number, entry and court; the houses that host, ship or take the money are not the shop
//   finding   by the link of the home page in seven languages, else at the usual addresses, four at most, and never where robots.txt says no
//   register  valid, invalid, somebody else's, and an office that is silent; two names of one firm
//   asked     "is VAT number DE811115368 valid" goes to the register; a rate, a sentence with a number in it and a question about fraud do not
// Runs without the network: node tools/imprint-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
noNetwork(() => null);
const { vatOf, vatsIn, readImprint, imprintLinks, findImprint, readVies, sameFirm, createImprint, groundsOf, isImprint, IMPRINT, VATLANDS } = await import('../node/imprint.mjs'), { ask, canon, createExact } = await import('../node/exact.mjs');

say('numbers');
await proof('a number of each state is read as people write it; a letter too many, another state or a phone number is none', () => {
  const OK = { 'ATU12345678': 'ATU12345678', 'BE 0123.456.789': 'BE0123456789', 'DE 811 115 368': 'DE811115368', 'FR 40 303265045': 'FR40303265045', 'FRXX999999999': 'FRXX999999999', 'NL 123456789 B 01': 'NL123456789B01', 'IT-12345678901': 'IT12345678901', 'ES B12345678': 'ESB12345678', 'IE6388047V': 'IE6388047V', 'SE556710469901': 'SE556710469901', 'PL 123-456-78-90': 'PL1234567890', 'GR 123456789': 'EL123456789', 'DK43420623': 'DK43420623', 'XI123456789': 'XI123456789' };
  for (const [a, b] of Object.entries(OK)) assert.equal(vatOf(a)?.says, b, a); for (const a of ['DE81111536', 'DE8111153688', 'GB123456789', 'US123456789', 'ATU1234567', 'NL123456789', 'IT1234567890', 'hello', '', null]) assert.equal(vatOf(a), null, String(a)); assert.equal(VATLANDS.length, 28);
  assert.deepEqual(vatsIn('Umsatzsteuer-ID: DE 811 115 368 Tel.').map((x) => x.says), ['DE811115368']); assert.deepEqual(vatsIn('USt-IdNr. ATU 12345678\nUID: DE123456789').map((x) => x.says), ['ATU12345678', 'DE123456789']); assert.deepEqual(vatsIn('Order DE811115368 has been sent to you by our people in the warehouse'), []); assert.deepEqual(vatsIn('VAT included. Call us: 0800 123456789'), []);
});

say('imprint');
await proof('the firm with its form, the number, the entry and its court, out of imprints as they are written', () => {
  const a = readImprint('Impressum\nAngaben gemäß § 5 DDG\nyfoo Labs GmbH\nMusterstr. 1\n80331 München\nRegistergericht: Amtsgericht München, HRB 233 686\nUmsatzsteuer-ID: DE312824260\nHosting: Shopify International Limited\nZahlung über PayPal (Europe) S.à r.l.'); assert.equal(a.company, 'yfoo Labs GmbH'); assert.deepEqual(a.vat, ['DE312824260']); assert.match(a.entry, /Amtsgericht München/);
  assert.equal(readImprint('mymus AG, Am Anger 1, HRB 11421 Amtsgericht Passau, USt-IdNr: DE256344371').company, 'mymus AG'); assert.equal(readImprint('Kapten & Sohn GmbH\nHRB 93163 Amtsgericht Köln\nUSt-ID DE297165047').company, 'Kapten & Sohn GmbH'); assert.equal(readImprint('Certified B Corp\neverdrop GmbH\nHRB 253295 Amtsgericht München\nUSt-IdNr. DE327673069').company, 'everdrop GmbH'); assert.equal(readImprint('Zeedijk 68\n1012 AS Amsterdam\nBTW NL123456789B01').company, undefined); assert.equal(readImprint('Example Outdoor Ltd\nCompany number: 05678901').entry, 'company number 05678901'); assert.equal(readImprint('Boo Fashion AB, momsnr SE556710469901').company, 'Boo Fashion AB'); assert.equal(readImprint('KoRe Handels GmbH & Co. KG USt-ID DE281415364').company, 'KoRe Handels GmbH & Co. KG');
});
await proof('a person behind a shop is never named, neither from the imprint nor from the register', () => {
  const p = readImprint('Impressum\nErika Musterfrau\nEinzelunternehmerin\nMusterweg 3, 50667 Köln\nTelefon 0221 123456\nUSt-IdNr.: DE123456789'); assert.equal(p.company, undefined); assert.doesNotMatch(JSON.stringify(p), /Erika|Muster|0221/); const v = readVies({ isValid: true, userError: 'VALID', name: 'ROSSI MARIO' }); assert.deepEqual(v, { state: 'valid', person: true }); const g = groundsOf({ at: '2026-12-24T10:00:00Z', url: 'https://x.example/i', vat: ['IT12345678901'], register: { number: 'IT12345678901', ...v } }, 'x.example'); assert.doesNotMatch(JSON.stringify(g), /ROSSI/); assert.match(g.operator[1], /a person may run it/);
});

say('finding');
const web = (pages) => { const asked = []; return { asked, get: async (u) => { asked.push(u); const v = pages[u]; return v === undefined ? { status: 404, body: '' } : { status: 200, url: u, body: v }; } }; }, IM = '<p>Beispiel Schuhe GmbH</p><p>HRB 12345 Amtsgericht Köln</p><p>USt-IdNr.: DE123456789</p>';
await proof('by its link in seven languages, on its own domain alone; else at the usual addresses, four pages at most; its foot on the home page is enough', async () => {
  for (const [t, h] of [['Impressum', '/a'], ['Mentions légales', '/b'], ['Aviso legal', '/c'], ['Note legali', '/d'], ['Colofon', '/e'], ['Legal notice', '/f'], ['Informacje o firmie', '/g']]) assert.deepEqual(imprintLinks(`<a href="/cart">Cart</a><a class="x" href="${h}"><span>${t}</span></a>`, 'https://shop.example.com/'), [`https://shop.example.com${h}`], t); assert.deepEqual(imprintLinks('<a href="https://evil.example.net/impressum">Impressum</a><a href="mailto:x@y.z">Impressum</a>', 'https://shop.example.com/'), []);
  const l = web({ 'https://s.example.com/': '<a href="/wir">Impressum</a>', 'https://s.example.com/wir': IM }), f = await findImprint('s.example.com', l.get); assert.equal(f.url, 'https://s.example.com/wir'); assert.equal(f.company, 'Beispiel Schuhe GmbH'); const u = web({ 'https://s.example.com/': 'hello', 'https://s.example.com/policies/legal-notice': IM }); assert.equal((await findImprint('s.example.com', u.get)).vat[0], 'DE123456789'); const n = web({ 'https://s.example.com/': 'hello' }), none = await findImprint('s.example.com', n.get); assert.equal(none.none, true); assert.ok(n.asked.length <= 2 + IMPRINT.tries, String(n.asked.length)); const foot = web({ 'https://s.example.com/': IM }); assert.equal((await findImprint('s.example.com', foot.get)).url, 'https://s.example.com/'); assert.equal(foot.asked.length, 2);
});
await proof('the imprint of a sole trader without a VAT number is an imprint: it is not called missing, and the person is not named', async () => {
  const SOLE = '<nav><a href="/">Start</a></nav><h1>Impressum</h1><p>Angaben gemäß § 5 DDG</p><p>Erika Musterfrau</p><p>Muster Design (Einzelunternehmen)</p><p>Musterweg 3, 50667 Köln</p><p>E-Mail: hallo@s.example.com</p><p>Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</p>';
  for (const pages of [{ 'https://s.example.com/': '<a href="/wer">Impressum</a>', 'https://s.example.com/wer': SOLE }, { 'https://s.example.com/': 'hello', 'https://s.example.com/impressum': SOLE }]) { const f = await findImprint('s.example.com', web(pages).get), at = Object.keys(pages)[1]; assert.deepEqual(f, { url: at, stands: true }); assert.doesNotMatch(JSON.stringify(f), /Erika|Muster/); }
  const g = groundsOf({ at: '2026-12-30T00:00:00Z', url: 'https://s.example.com/impressum', stands: true }, 's.example.com'); assert.equal(g.operator[0], 'for'); assert.match(g.operator[1], /has an imprint/); assert.match(g.operator[2].not, /not named here/); assert.equal(g.register[0], 'nothing_found');
  // a page at that address that is none stays none: an error page, a shop page with a mail address, a law quoted without anybody to write to
  for (const x of ['<h1>Page not found</h1><p>mail us: a@b.com</p>', '<h1>Sale</h1><p>shoes@b.com</p>', '<p>§ 5 DDG asks for an imprint.</p>']) assert.equal((await findImprint('s.example.com', web({ 'https://s.example.com/': 'hello', 'https://s.example.com/impressum': x }).get)).none, true, x); assert.equal(isImprint('Inhaberin: X, hallo (at) laden.de'), true);
  // a firm found later, or a number, goes before it
  const both = await findImprint('s.example.com', web({ 'https://s.example.com/': 'hello', 'https://s.example.com/impressum': SOLE, 'https://s.example.com/imprint': IM }).get); assert.equal(both.company, 'Beispiel Schuhe GmbH');
});
await proof('where robots.txt says no it is not read, and that is said', async () => { const a = web({ 'https://s.example.com/robots.txt': 'User-agent: *\nDisallow: /\n', 'https://s.example.com/': IM }); assert.deepEqual(await findImprint('s.example.com', a.get), { closed: true }); assert.equal(a.asked.length, 1); const b = web({ 'https://s.example.com/robots.txt': 'User-agent: *\nDisallow: /wir\n', 'https://s.example.com/': '<a href="/wir">Impressum</a>', 'https://s.example.com/wir': IM }); assert.equal((await findImprint('s.example.com', b.get)).none, true); assert.ok(!b.asked.includes('https://s.example.com/wir')); });

say('register');
await proof('valid, invalid and silent are three things; two names of one firm are one, two firms are two', () => {
  assert.deepEqual(readVies({ isValid: true, userError: 'VALID', name: '---' }), { state: 'valid' }); assert.equal(readVies({ isValid: false, userError: 'INVALID' }).state, 'invalid'); for (const e of ['MS_UNAVAILABLE', 'MS_MAX_CONCURRENT_REQ', 'TIMEOUT', 'SERVICE_UNAVAILABLE', 'INVALID_INPUT']) assert.equal(readVies({ isValid: false, userError: e }).state, 'unknown', e); assert.equal(readVies(null).state, 'unknown');
  for (const [a, b] of [['Boozt Fashion AB', 'BOOZT FASHION AB'], ['Google Ireland Ltd', 'GOOGLE IRELAND LIMITED'], ['Café Müller GmbH', 'CAFE MULLER GMBH'], ['x-kom sp. z o.o.', 'X-KOM SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ']]) assert.equal(sameFirm(a, b), true, `${a} · ${b}`); for (const [a, b] of [['Example Shoes GmbH', 'SOMEBODY ELSE APS'], ['Nord Handels GmbH', 'Süd Handels GmbH']]) assert.equal(sameFirm(a, b), false, `${a} · ${b}`); assert.equal(sameFirm('GmbH', 'X GmbH'), null);
});
await proof('kept for thirty days; a silent office is asked again after a day; asked twice at once it is looked for once', async () => {
  const m = new Map(), kv = { get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); } }; let t = Date.parse('2026-12-24T10:00:00Z'), said = { isValid: false, userError: 'MS_UNAVAILABLE' }; const w = web({ 'https://s.example.com/': IM }), get = async (u) => (u.startsWith(IMPRINT.vies) ? { status: 200, body: JSON.stringify(said) } : w.get(u)), I = createImprint({ kv, get, now: () => t });
  const [a] = await Promise.all([I.whoRuns('s.example.com', { wait: 5000 }), I.whoRuns('s.example.com', { wait: 5000 })]); assert.equal(a.register.state, 'unknown'); assert.equal(w.asked.length, 2); said = { isValid: true, userError: 'VALID', name: 'BEISPIEL SCHUHE GMBH' }; await I.whoRuns('s.example.com', { wait: 5000 }); assert.equal(w.asked.length, 2); t += 25 * 3600e3; const b = await I.whoRuns('s.example.com', { wait: 5000 }); assert.equal(b.register.state, 'valid'); assert.equal(b.register.fits, true); t += 29 * 864e5; await I.whoRuns('s.example.com', { wait: 5000 }); assert.equal(w.asked.length, 4);
});

say('asked');
await proof('a question about a number goes to its register and is not kept; a rate, a sentence and a question about fraud do not', async () => {
  for (const [q, k] of [['is VAT number DE811115368 valid', 'DE811115368'], ['check vat IE6388047V', 'IE6388047V'], ['USt-IdNr DE 811 115 368 gültig', 'DE811115368'], ['VIES ATU70582489', 'ATU70582489'], ['who does VAT number DK43420623 belong to', 'DK43420623'], ['numéro de TVA FR40303265045 valide', 'FR40303265045']]) { const x = ask(q); assert.equal(x?.key, `vies:${k}`, q); assert.equal(canon(x), null); }
  for (const q of ['vat rate in Germany', 'is DE811115368 a scam', 'invoice DE811115368 for shoes', 'DE 2026 minimum wage', 'flight LH 1234567 status', 'vat number format Germany']) assert.notEqual(ask(q)?.id, 'vat.number', q);
  const e = createExact({ deadlineMs: 2000, fetch: async (u) => { assert.match(String(u), /vies\/rest-api\/ms\/IE\/vat\/6388047V$/); return Response.json({ isValid: true, userError: 'VALID', name: 'GOOGLE IRELAND LIMITED' }); } }), r = await e.get(e.ask('check vat IE6388047V')); assert.match(r.found, /valid, belongs to GOOGLE IRELAND LIMITED/); const s = createExact({ deadlineMs: 2000, fetch: async () => Response.json({ isValid: false, userError: 'MS_UNAVAILABLE' }) }), n = await s.get(s.ask('check vat IE6388047V')); assert.doesNotMatch(String(JSON.stringify(n)), /not valid/);
});

await finish('imprint-proof.mjs', [
  ['a silent office means invalid', 'node/imprint.mjs', "e === 'INVALID' && j.isValid === false", 'j?.isValid === false'],
  ['a person is named', 'node/imprint.mjs', ': n ? { person: true } : {})', ': n ? { name: n } : {})'],
  ['robots.txt is not followed', 'node/imprint.mjs', "if (!may(base)) return { closed: true };", ''],
  ['a sole trader has no imprint', 'node/imprint.mjs', "  return best || stands || { none: true", "  return best || { none: true"],
  ['every page is an imprint', 'node/imprint.mjs', 'return SPEAKS.test(t) && REACH.test(t);', 'return true;'],
  ['any long number is a VAT number', 'node/imprint.mjs', 'if (!NEAR.test(t.slice(Math.max(0, m.index - 90), m.index + 12))) continue;', ''],
  ['every firm is the same firm', 'node/imprint.mjs', '.length * 2 >= x.size; }', '.length >= 0; }'],
  ['a number is kept to be asked again', 'node/exact.mjs', "if (a === 'vies') return null;", "if (a === 'vies') return last;"],
]);
