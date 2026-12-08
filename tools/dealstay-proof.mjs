// Mare Liberum · proof of the way back to the store a person chose (3.156, Lotse-Werft 2 of 4 Dec 2026). People checked prices
// from the buy pages, the check found the item cheaper at stores they had never heard of, and the page for people offered no
// link to the store they had chosen: nobody went to any store. It proves, without the network:
//   stay     when the button leads to another store, the page checked keeps its own step right under the button's words: "Or
//            the page you checked", its store, its price, how much more it costs, a link marked as place 0 for the beacon
//   never    no such step for a page under a store caution, for a page out of stock, in another currency, or when the button
//            already leads to the page checked; the button itself stays as it was (the cheapest offer without a caution)
//   verdict  the beacon of the page names the verdict's word; the sea keeps only the words of its fixed list and only from the
//            price check page, and counts a click by verdict (today.by_verdict) and a click on the page checked apart
//            (today.page_checked); the counts of before (clicks, first_offer, other, from, checkout) are unchanged
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/dealstay-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { dealPageHtml, buyStay, buyPick, outScript, OUT_LINE, BUY_WORDS } = await imp('dealpage.mjs');
const { createDealOut, outOf, DEAL_OUT } = await imp('dealout.mjs');
const { memoryKv } = await imp('flow.mjs');

const BASE = 'https://sea.dealstay-proof.dev';
// the answer of a check as the JSON gives it: the page checked at 115.99 USD, one offer far below under a caution, the cheapest
// offer without one at 89.95 USD, one in another currency and one dearer
const answer = (over = {}) => ({
  found: true, q: 'Trail Runner 9', page: { host: 'chosen.dealstay-proof.dev', url: 'https://chosen.dealstay-proof.dev/products/trail-9' },
  product: { name: 'Trail Runner 9', price: 115.99, currency: 'USD', in_stock: true, url: 'https://chosen.dealstay-proof.dev/products/trail-9' },
  verdict: { word: 'cheaper-elsewhere', lines: ['On this page: 115.99 USD, in stock.', '3 other stores list the same item for less.'] },
  elsewhere: [
    { store: 'Steal Shoes', title: 'Trail Runner 9', price: 68, currency: 'USD', in_stock: true, url: 'https://steal.dealstay-proof.dev/p/1', caution: '38 % below the median of the offers found (109.95 USD)' },
    { store: 'Cheap Shoes', title: 'Trail Runner 9', price: 89.95, currency: 'USD', in_stock: true, url: 'https://cheap.dealstay-proof.dev/p/2', checkout: 'https://cheap.dealstay-proof.dev/cart/2' },
    { store: 'Euro Shoes', title: 'Trail Runner 9', price: 50, currency: 'EUR', in_stock: true, url: 'https://euro.dealstay-proof.dev/p/3' },
    { store: 'Dear Shoes', title: 'Trail Runner 9', price: 106.99, currency: 'USD', in_stock: true, url: 'https://dear.dealstay-proof.dev/p/4' },
  ],
  ...over,
});
const step = (html) => /<p class="buy-step">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? null;
const stayOf = (html) => /<small>Or the page you checked: <a href="([^"]*)" rel="nofollow noopener"([^>]*)>([^<]*)<\/a>([^<]*)<\/small>/.exec(step(html) || '');

console.log('stay');
await proof('the button leads to the cheapest store without a caution, and right under its words the page checked keeps its own step: store, price, how much more, place 0', () => {
  const h = dealPageHtml(answer(), BASE), s = step(h);
  assert.ok(s, 'the step on top');
  assert.ok(/^<a class="buy" href="https:\/\/cheap\.dealstay-proof\.dev\/p\/2" rel="nofollow noopener" data-out="cheap\.dealstay-proof\.dev" data-rank="2" data-top="1"/.test(s), s.slice(0, 200));
  const m = stayOf(h); assert.ok(m, 'the step back to the page checked');
  assert.equal(m[1], 'https://chosen.dealstay-proof.dev/products/trail-9');
  assert.equal(m[2], ' data-out="chosen.dealstay-proof.dev" data-rank="0"', 'marked as place 0, not as the button on top');
  assert.equal(m[3], 'chosen.dealstay-proof.dev – 115.99 USD');
  assert.equal(m[4], ' (26.04 USD more than the button).');
  // right under the button's own words, before the sentence for whoever shops for someone
  assert.ok(s.indexOf('nobody paid for this place.</small><br><small>Or the page you checked:') > 0, 'under the button\'s words');
  assert.ok(s.indexOf('Or the page you checked:') < s.indexOf(BUY_WORDS.agent.slice(0, 20)), 'before the sentence for shoppers');
  assert.equal((h.match(/Or the page you checked:/g) || []).length, 1, 'once');
  assert.deepEqual(buyStay(answer()), { store: 'chosen.dealstay-proof.dev', price: 115.99, currency: 'USD', url: 'https://chosen.dealstay-proof.dev/products/trail-9', rank: 0, own: true, more: 26.04 });
});

console.log('never');
await proof('no step back for a page under a store caution: the button still leads to the other store, and the page says why there is no link to it', () => {
  const h = dealPageHtml(answer({ store_risk: { level: 'caution', signals: [{ code: 'other_brand', says: 'x' }], line: 'Caution', rule: 'r' } }), BASE);
  assert.equal(stayOf(h), null); assert.ok(!h.includes('Or the page you checked'));
  assert.ok(/<a class="buy" href="https:\/\/cheap\.dealstay-proof\.dev\/p\/2"/.test(h), 'the button stays');
  assert.equal(buyStay(answer({ store_risk: { level: 'caution' } })), null);
});
await proof('no step back for a page out of stock, without a price, or when nothing else is cheaper (the button is the page itself)', () => {
  const p = answer().product;
  assert.equal(stayOf(dealPageHtml(answer({ product: { ...p, in_stock: false } }), BASE)), null, 'out of stock');
  assert.equal(stayOf(dealPageHtml(answer({ product: { ...p, price: null } }), BASE)), null, 'no price');
  const own = dealPageHtml(answer({ product: { ...p, price: 59 }, verdict: { word: 'lowest-found', lines: ['On this page: 59 USD.'] } }), BASE);
  assert.ok(/<a class="buy" href="https:\/\/chosen\.dealstay-proof\.dev\/products\/trail-9"/.test(own), 'the button is the page itself');
  assert.equal(stayOf(own), null, 'no second link to the same page'); assert.ok(own.includes(BUY_WORDS.own));
  assert.equal(stayOf(dealPageHtml(answer({ elsewhere: [] }), BASE)), null, 'nothing else');
});
await proof('the button is unchanged: never an offer under a caution, never another currency, the cheapest left', () => {
  const pick = buyPick(answer());
  assert.equal(pick.url, 'https://cheap.dealstay-proof.dev/p/2'); assert.equal(pick.price, 89.95); assert.equal(pick.currency, 'USD'); assert.equal(pick.rank, 2);
  const h = dealPageHtml(answer(), BASE);
  assert.equal((h.match(/class="buy"/g) || []).length, 1, 'one button');
  assert.ok(!step(h).includes('steal.dealstay-proof.dev') && !step(h).includes('euro.dealstay-proof.dev'));
});

console.log('verdict');
await proof('the beacon of the page names the verdict\'s word; a word out of the pattern is left out; the old line stays without a word', () => {
  const h = dealPageHtml(answer(), BASE), tail = h.slice(h.indexOf('</main>'));
  assert.ok(tail.includes(",top:a.dataset.top==='1',word:'cheaper-elsewhere'}"), 'the word in the beacon');
  assert.ok(!outScript("x'+alert(1)+'").includes('alert'), 'nothing but letters and hyphens');
  assert.ok(!OUT_LINE.includes('word:'), 'the line without a verdict');
  const none = dealPageHtml(answer({ verdict: { word: 'no-comparison', lines: ['x'] }, elsewhere: [] }), BASE);
  assert.ok(none.slice(none.indexOf('</main>')).includes("word:'no-comparison'"), 'the button of the page itself carries its verdict too');
});
await proof('the sea keeps only the words of its fixed list, only from the price check page', () => {
  const o = (x) => outOf(JSON.stringify({ door: 'deal', host: 'cheap.dealstay-proof.dev', rank: 2, top: true, ...x }));
  assert.equal(o({ word: 'cheaper-elsewhere' }).word, 'cheaper-elsewhere');
  for (const w of DEAL_OUT.words) assert.equal(o({ word: w }).word, w);
  assert.equal(o({ word: 'great-deal' }).word, null, 'a word not on the list');
  assert.equal(o({ word: ['cheaper-elsewhere'] }).word, null, 'not a string');
  assert.equal(o({}).word, null, 'no word');
  assert.equal(outOf(JSON.stringify({ door: 'buy', host: 'cheap.dealstay-proof.dev', rank: 2, word: 'cheaper-elsewhere' })).word, null, 'the buy page has no verdict');
});
await proof('a click counts by verdict and, on the page checked, apart; the counts of before are unchanged; once per network and store', async () => {
  let t = '2026-12-04T08:00:00.000Z';
  const kv = memoryKv(), out = createDealOut(kv, { now: () => t });
  const self = BASE, m = (ip) => ({ kind: 'browser', driven: false, own: false, readOnly: false, site: 'same-origin', mode: 'no-cors', dest: 'empty', origin: self, self, referer: `${self}/deal?url=x`, ip });
  const o = (x) => outOf(JSON.stringify({ door: 'deal', ...x }));
  assert.equal(out.count(m('198.51.100.1'), o({ host: 'cheap.dealstay-proof.dev', rank: 2, top: true, word: 'cheaper-elsewhere' })), true);
  assert.equal(out.count(m('198.51.100.1'), o({ host: 'cheap.dealstay-proof.dev', rank: 2, top: true, word: 'cheaper-elsewhere' })), false, 'once per network and store');
  assert.equal(out.count(m('198.51.100.2'), o({ host: 'chosen.dealstay-proof.dev', rank: 0, top: false, word: 'cheaper-elsewhere' })), true);
  assert.equal(out.count(m('198.51.100.3'), o({ host: 'chosen.dealstay-proof.dev', rank: 0, top: true, word: 'lowest-found' })), true);
  assert.equal(out.count(m('198.51.100.4'), o({ host: 'dear.dealstay-proof.dev', rank: 4, top: false })), true, 'a beacon of before, without a word');
  const s = (await out.stats()).today;
  assert.equal(s.clicks, 4); assert.equal(s.first_offer, 2); assert.equal(s.other, 2); assert.deepEqual(s.from, { deal: 4, buy: 0 }); assert.equal(s.checkout, 0);
  assert.equal(s.page_checked, 2, 'two clicks on the page checked');
  assert.deepEqual(s.by_verdict, { 'cheaper-elsewhere': 2, 'lowest-found': 1 });
  assert.ok(/People who opened a store/.test((await out.stats()).line));
  assert.ok((await out.stats()).rule.includes('the word of the check\'s verdict'));
  // kept and read back on the next day's start: the day of before keeps its words; a new day starts at zero
  await out.settle(); const kept = await kv.get('out:day:2026-12-04'); assert.deepEqual(kept.words, { 'cheaper-elsewhere': 2, 'lowest-found': 1 }); assert.equal(kept.page, 2);
  t = '2026-12-05T00:10:00.000Z'; const n = (await out.stats()).today; assert.equal(n.clicks, 0); assert.deepEqual(n.by_verdict, {}); assert.equal(n.page_checked, 0);
  // a day kept before 3.156 (no words, no page) reads as zero, and a word not on the list in the store is dropped
  await kv.set('out:day:2026-12-03', { clicks: 3, top: 1, other: 2, deal: 3, buy: 0, checkout: 0, hosts: {}, words: { bogus: 9 } });
  t = '2026-12-03T12:00:00.000Z'; const old = (await createDealOut(kv, { now: () => t }).stats()).today;
  assert.equal(old.clicks, 3); assert.equal(old.page_checked, 0); assert.deepEqual(old.by_verdict, {});
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['no step back to the page checked', 'node/dealpage.mjs', 'buyHtml(pick, again, mark, buyStay(x, pick))', 'buyHtml(pick, again, mark)'],
    ['a step back under a store caution', 'node/dealpage.mjs', '  const own = buyOffers(r).find((o) => o.own);\n', '  const own = buyOffers({ ...r, store_risk: null }).find((o) => o.own);\n'],
    ['a second link when the button is the page itself', 'node/dealpage.mjs', '  if (!pick || pick.own) return null;\n', '  if (!pick) return null;\n'],
    ['the step back marked as the button on top', 'node/dealpage.mjs', '${outMark(st.url, 0)}', '${outMark(st.url, 0, true)}'],
    ['the step back under the shoppers\' sentence', 'node/dealpage.mjs', '<br><small>${esc(words)}</small>${stayHtml(stay)}<br><small>${esc(BUY_WORDS.agent)}</small></p>', '<br><small>${esc(words)}</small><br><small>${esc(BUY_WORDS.agent)}</small>${stayHtml(stay)}</p>'],
    ['the beacon without the verdict', 'node/dealpage.mjs', "outScript(x.verdict?.word) : ''", "OUT_LINE : ''"],
    ['any word in the beacon', 'node/dealpage.mjs', "const w = /^[a-z-]{3,40}$/.test(String(word)) ? String(word) : '';", "const w = String(word || '');"],
    ['any word kept', 'node/dealout.mjs', "const word = door === 'deal' && DEAL_OUT.words.includes(o.word) ? o.word : null;", "const word = typeof o.word === 'string' ? o.word : null;"],
    ['no count by verdict', 'node/dealout.mjs', '      if (o.word) b.words[o.word] = (b.words[o.word] || 0) + 1;\n', ''],
    ['the page checked not counted apart', 'node/dealout.mjs', "      if (o.door === 'deal' && o.rank === 0) b.page += 1;\n", ''],
    ['the words of a day not merged', 'node/dealout.mjs', '    o.page += Number(src.page) || 0;\n', ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-dealstay-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/dealstay-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
