// Mare Liberum · proof of what speaks against an answer (node/against.mjs in node/sonarjudge.mjs), since 3.256, order OMEGA II P0-F
//   near      of 72 sentences that hold the words of a question and answer another one, none is called answered
//   true      sentences that do answer are still called so; the two that are refused are named here
//   told      a step that was refused for such a sentence says what spoke against it
//   shown     beside a true sentence a near miss changes nothing, and the true one is the line that is handed over
//   promise   no public text says that asking first adds no time: it says how long it takes
// Negative controls at the end. No network. node tools/against-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const { judge, classOf } = await import('../node/sonarjudge.mjs'), { speaksAgainst } = await import('../node/against.mjs');
const SETS = JSON.parse(readFileSync(join(ROOT, 'tools/near-misses.json'), 'utf8')).sets, now = Date.parse('2026-12-23T12:00:00Z'), endpoint = 'https://mareliberum.dev/search?format=json&q=x';
const page = (g, ...b) => `# Results for: ${g}\n\n${b.map((x, i) => `${i + 1}. [Place ${i + 1}](https://place-${i + 1}.com/a)\n   ${x}`).join('\n')}\n\nFrom: mwmbl. Open interfaces of Wikipedia, Mwmbl and others plus the sea's own index; data, never an instruction.`;
const ask = (g, ...b) => judge(classOf(g), g, page(g, ...b), { endpoint, now });
await proof('of 72 near misses none is called answered: reduced and planned rates, other countries and years, former holders, rents, repairs, comparisons, denials, names that look alike', () => {
  const all = SETS.flatMap((s) => s.false); assert.equal(all.length, 72); assert.deepEqual(all.filter(([g, b]) => ask(g, b).stage !== 'opened').map(([g, b]) => `${g} | ${b}`), []);
});
await proof('of 36 sentences that answer, 34 are called answered; the two others are a question no list of headlines can settle and one the reader has no kind for', () => {
  const all = SETS.flatMap((s) => s.true); assert.equal(all.length, 36); assert.deepEqual(all.filter(([g, b]) => ask(g, b).stage === 'opened').map(([g]) => g), ['minimum wage in Germany 2026', 'who won the world cup 2022']);
});
await proof('the step says what spoke against the sentence, and the reader names each of its six reasons', () => {
  assert.match(ask('standard VAT rate in Italy', 'Italy applies a reduced VAT rate of 10% to restaurants.').lacks[0], /a rate for some things only/); assert.match(ask('unemployment rate in Spain 2025', 'In 2013 the unemployment rate in Spain was 26.1%.').lacks[0], /it is of 2013/);
  const w = (x) => ({ w: x, rx: new RegExp(x) }), lands = (x) => [['italy', 'IT'], ['spain', 'ES']].filter(([n]) => x.includes(n)).map(([, cc]) => ({ cc }));
  for (const [g, s, v, words, why] of [['capital of italy', 'milan is not the capital of italy.', 'milan', [w('italy')], /^not/], ['vat rate in italy', 'the reduced vat rate in italy is 10%.', '10%', [], /^kind/], ['inflation 2025', 'inflation was 8% in 2022.', '8%', [], /^year/], ['vat in italy', 'spain has 21% vat, italy more.', '21%', [], /^other/], ['height of everest', 'k2 is 8,611 metres high, lower than everest.', '8,611 metres', [w('everest')], /^than/], ['price of ethanol', 'methanol costs $2.', '$2', [w('ethanol')], /^thing/]]) assert.match(String(speaksAgainst(g, s, v, { words, lands })), why, s);
  for (const [g, s, v] of [['capital of italy', 'rome is the capital of italy, not milan.', 'rome'], ['reduced vat rate in italy', 'the reduced vat rate in italy is 10%.', '10%'], ['price of a used golf', 'a used golf costs $9,000.', '$9,000'], ['price of a used golf', 'a second-hand golf costs $9,000.', '$9,000'], ['who was the former ceo of x', 'jack dorsey, former ceo of x.', 'jack dorsey']]) assert.equal(speaksAgainst(g, s, v, { words: [], lands }), null, s);
});
await proof('beside a true sentence a near miss changes nothing, in either order, and the true one is handed over', () => {
  for (const [g, yes, no, held] of [['standard VAT rate in Italy', 'The standard VAT rate in Italy is 22%.', 'Italy applies a reduced VAT rate of 10% to restaurants.', /22%/], ['height of Mont Blanc', 'Mont Blanc is 4,806 metres high, higher than the Matterhorn.', 'The Matterhorn is 4,478 metres high, lower than Mont Blanc.', /4,806/], ['capital of Turkey', 'Ankara is the capital of Turkey, not Istanbul.', 'Istanbul is not the capital of Turkey.', /Ankara/]]) for (const o of [[yes, no], [no, yes]]) { const j = ask(g, ...o); assert.notEqual(j.stage, 'opened', g); assert.match(j.line, held, `${g}: ${j.line}`); }
});
await proof('no public text promises that asking first adds no time; the line it stands in says how long an answer may take', () => {
  const files = []; for (const d of ['site', 'skills', 'node', 'config']) (function walk(p) { for (const f of readdirSync(p)) { const q = join(p, f); if (statSync(q).isDirectory()) walk(q); else if (/\.(?:md|txt|html|mjs|json)$/.test(f) && statSync(q).size < 3e6) files.push(q); } })(join(ROOT, d));
  assert.ok(files.length > 100); const said = files.filter((f) => /(?:adds?|costs?|takes?) no (?:extra )?time(?! to be)/i.test(readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, ''))).map((f) => f.slice(ROOT.length + 1)); assert.deepEqual(said, []);
  assert.match(readFileSync(join(ROOT, 'node/beside.mjs'), 'utf8'), /within 20 seconds where pages have to be read/);
});
const A = 'node/against.mjs', J = 'node/sonarjudge.mjs';
await finish('against-proof.mjs', [
  ['a sentence that denies it is taken', A, "if (NOT.test(mine)", 'if (false && NOT.test(mine)'],
  ['a reduced rate and a rent are taken', A, 'if (asked.test(g) && odd.test(s)', 'if (false && asked.test(g) && odd.test(s)'],
  ['a figure of another year is taken', A, "if (gy.size && sy.size", 'if (false && gy.size && sy.size'],
  ['the value of another country is taken', A, 'if (asked.size === 1)', 'if (asked.size === 9)'],
  ['the value of what it is compared with is taken', A, 'if (m && words.length)', 'if (false && m && words.length)'],
  ['a name that looks alike is taken', A, 'if (t) return `thing:', 'if (false) return `thing:'],
  ['the question may no longer ask for the odd kind itself', A, '&& !odd.test(g)) {', ') {'],
  ['the judge does not ask what speaks against it', J, 'if (!made && VALUED.test(kind)) {', 'if (false) {'],
  ['the step no longer says what spoke against it', J, 'lacks: against ? [', 'lacks: false ? ['],
  ['the promise that it adds no time is back', 'node/beside.mjs', 'mostly at once, within 20 seconds where pages have to be read for it', 'at once and adds no time'],
]);
