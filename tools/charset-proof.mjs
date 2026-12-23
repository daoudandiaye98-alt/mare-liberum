#!/usr/bin/env node
// Mare Liberum · proof of reading pages in the alphabets of their time (node/charset.mjs), since 3.251
//   bytes      sound UTF-8 is UTF-8 whatever a header says; a mark at the first bytes counts; a character cut at the end is no fault
//   said       the header, then the page itself; a name nobody knows falls through; a page that says UTF-8 and is not is read by its language
//   the door   /r, /read and the site check give a German, a Russian, a Japanese and a Chinese page whole, and an entity in a title as its letter
// Negative controls at the end. No network. node tools/charset-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
// text into bytes of one alphabet, by turning its own table round
const table = (enc) => { const d = new TextDecoder(enc), m = new Map(); for (let i = 0; i < 256; i++) { const c = d.decode(new Uint8Array([i])); if (c.length === 1 && c !== '\ufffd' && !m.has(c)) m.set(c, [i]); } if (/jis|gb|big5|euc/.test(enc)) for (let a = 0x81; a < 0xff; a++) for (let b = 0x40; b < 0xff; b++) { const c = d.decode(new Uint8Array([a, b])); if (c.length === 1 && c !== '\ufffd' && !m.has(c)) m.set(c, [a, b]); } return m; }, T = {}, bytesOf = (s, enc) => { const m = (T[enc] ||= table(enc)); return new Uint8Array([...s].flatMap((c) => m.get(c) || assert.fail(`${c} is not in ${enc}`))); };
const DE = 'Grundsätzliche Vorteile: Für die Förderung in Köln genügt eine Größe über 600 Watt, übrigens auch ohne Maß.', RU = 'Тепловой насос в старом доме работает, если температура воды ниже пятидесяти пяти градусов.', JA = '東京の天気は晴れです。気温は二十度で、風は弱いです。', ZH = '热泵在旧房子里也能工作，前提是水温低于五十五度。', page = (body, head = '', lang = '') => `<!doctype html><html${lang ? ` lang="${lang}"` : ''}><head>${head}<title>H&#252;rden</title></head><body><main><h1>1</h1><p>${body} ${body}</p><p>${body}</p></main></body></html>`;
const { charsetOf, textOf } = await import('../node/charset.mjs'), u8 = (s) => new TextEncoder().encode(s);
await proof('the bytes decide first: sound UTF-8 stays UTF-8 whatever the header says, a mark counts, a character cut off at the end is no fault, plain ASCII is nothing to doubt', () => {
  assert.equal(charsetOf(u8(DE), 'text/html; charset=iso-8859-1'), 'utf-8'); assert.equal(textOf(u8(DE), 'text/html; charset=iso-8859-1'), DE); assert.equal(textOf(u8(DE).slice(0, u8('Grundsä').length - 1)).slice(0, 6), 'Grunds'); assert.equal(charsetOf(u8('Grundsä').slice(0, -1)), 'utf-8'); assert.equal(charsetOf(u8('plain')), 'utf-8'); assert.equal(textOf(new Uint8Array()), '');
  assert.equal(textOf(new Uint8Array([0xff, 0xfe, 0x41, 0, 0xfc, 0])), 'Aü'); assert.equal(textOf(new Uint8Array([0xfe, 0xff, 0, 0x41, 0, 0xfc])), 'Aü'); assert.equal(textOf(new Uint8Array([0xef, 0xbb, 0xbf, 0x41])), 'A'); for (const bad of [[0xc0, 0x80], [0xed, 0xa0, 0x80], [0xf5, 0x80, 0x80, 0x80], [0xe0, 0x80, 0x80]]) assert.notEqual(charsetOf(new Uint8Array([...bad, 0x41, 0x41, 0x41, 0x41])), 'utf-8', String(bad));
});
await proof('then the header, then the page itself, then its language; a name nobody knows and one that is untrue fall through', () => {
  const de = bytesOf(DE, 'windows-1252'), w = (s, enc) => bytesOf(s, enc); assert.equal(textOf(de, 'text/html; charset=ISO-8859-1'), DE); assert.equal(textOf(de, 'text/html'), DE); assert.equal(textOf(de, 'text/html; charset="utf-8"'), DE, 'it says UTF-8 and is not'); assert.equal(textOf(de, 'text/html; charset=no-such-thing'), DE); assert.equal(textOf(w(RU, 'koi8-r'), 'text/html;charset=koi8-r'), RU);
  assert.ok(textOf(w(page(RU, '<meta charset="windows-1251">'), 'windows-1251')).includes(RU)); assert.ok(textOf(w(page(JA, '<meta http-equiv="Content-Type" content="text/html; charset=Shift_JIS">'), 'shift_jis')).includes(JA)); assert.ok(textOf(w(page(ZH, '', 'zh-CN'), 'gb18030')).includes(ZH)); assert.ok(textOf(w(page(RU, '', 'ru'), 'windows-1251')).includes(RU)); assert.ok(textOf(w(page(DE, '<meta charset="utf-8">', 'de'), 'windows-1252')).includes(DE));
  const j = new Uint8Array([...u8('<meta charset="iso-2022-jp">'), 0x1b, 0x24, 0x42, 0x45, 0x6c, 0x35, 0x7e, 0x1b, 0x28, 0x42]); assert.match(textOf(j), /東京/, 'an alphabet that hides in plain ASCII, named by the page');
  const big = new Uint8Array(3_000_000).fill(0x61); big[2_999_990] = 0xfc; const t = performance.now(); charsetOf(big); assert.ok(performance.now() - t < 400, 'three megabytes in a moment');
});
const S = { '/de': [page(DE, '', 'de'), 'windows-1252', 'text/html'], '/ru': [page(RU, '<meta charset="windows-1251">'), 'windows-1251', 'text/html'], '/ja': [page(JA), 'shift_jis', 'text/html; charset=Shift_JIS'], '/zh': [page(ZH, '<meta charset="gb2312">'), 'gb18030', 'text/html'] };
noNetwork(async (u) => { const p = new URL(String(u)).pathname, s = S[p]; return s ? new Response(bytesOf(s[0], s[1]), { status: 200, headers: { 'content-type': s[2] } }) : new Response('User-agent: *\nAllow: /\n', { status: /robots/.test(p) ? 200 : 404, headers: { 'content-type': 'text/plain' } }); });
const { ask } = await nodeOf();
await proof('the reader gives a German, a Russian, a Japanese and a Chinese page of the old kind whole, as Markdown and as data, and the entity in the title as its letter', async () => {
  for (const [p, said] of [['/de', DE], ['/ru', RU], ['/ja', JA], ['/zh', ZH]]) { const a = await ask(`/r/https://old-example.org${p}`, { accept: 'text/markdown' }), b = await ask(`/read?url=https://old-example.org${p}`); assert.equal(a.s, 200, a.x.slice(0, 200)); assert.ok(a.x.includes(said), `${p}: ${a.x.slice(0, 200)}`); assert.ok(!a.x.includes('\ufffd')); assert.ok(b.j.markdown.includes(said)); assert.equal(b.j.title, 'Hürden'); }
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:charset'], /charset-proof/);
});
await finish('charset-proof.mjs', [
  ['every page is UTF-8', 'node/check.mjs', 'body: textOf(all, type)', 'body: new TextDecoder().decode(all)'],
  ['the header is believed against the bytes', 'node/charset.mjs', "if (u.sound && u.beyond) return 'utf-8';", ''],
  ['the page is not asked', 'node/charset.mjs', 'if (meta && !/^utf-(?:8|16)/.test(meta)) return meta;', ''],
  ['the language does not matter', 'node/charset.mjs', 'return LEGACY[lang] || LEGACY[lang.slice(0, 2)] || ', 'return '],
]);
