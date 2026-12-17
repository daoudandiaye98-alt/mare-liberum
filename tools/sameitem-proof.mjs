// Mare Liberum · proof of "another item under the same words" (3.232, node/sameitem.mjs, used by node/deal.mjs, node/dealnext.mjs,
// node/seen.mjs, node/storerisk.mjs and node/dealpage.mjs). The names, titles and prices are those of open price records of 16 and
// 17 Dec 2026. It proves:
//   titles   another maker's bed, puzzle, name plate, pack, colour, sort and child's size are other items, and the offers that are
//            the item under fewer or other words stay (the maker named, a model code, praise, a mark in front, knit and knitted)
//   later    a title that counts up a word of the name is a later generation; sizes, counts and parts are none (since 3.232.1)
//   shop     a small maker's own shop bears no caution because of other makers' goods; a shop that sells a model under its own
//            name as the brand keeps it
//   verdict  a page out of stock is not the lowest price, the lowest variant is not told as the same version, one shop under
//            three addresses is one store, an offer at the page's price bears no caution the page does not bear
//   words    the sentence for a person, the open record, the gift shelves and the title of a shared check say the same
// Negative controls at the end: each rule broken in a copy of node/, and this proof must fail there.
// Runs without the network: node tools/sameitem-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { DEAL, likeness, dealOf, wordsOf } = await imp('deal.mjs'), { anotherItem, ownWords, packsOf, likelyOthers } = await imp('sameitem.mjs');
const { dealLineFields } = await imp('dealnext.mjs'), { recordOf, recordSays, recordLead } = await imp('seen.mjs'), { storeRiskOfRecord } = await imp('storerisk.mjs'), { shareTitle } = await imp('dealpage.mjs');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const hostOf = (store) => `${store.toLowerCase().replace(/[^a-z0-9]/g, '')}.example`;
const o = (title, store, price, currency = 'USD', host = hostOf(store), path = '/products/x') => ({ title, price, currency, inStock: true, url: `https://${host}${path}`, checkout: `https://${host}/cart`, store, storeHost: host });
const check = (name, brand, host, price, offers, { currency = 'USD', stock = 'InStock', low = null, ...more } = {}) => dealOf({ product: { name, brand, price, low, currency, availability: stock, url: `https://${host}/products/p` }, page: { url: `https://${host}/products/p`, host, read: true }, offers, ...more });
const said = (r) => r.verdict.lines.join(' | ');
const why = (name, title, of = {}) => anotherItem(name, title, of, wordsOf);

console.log('titles');
await proof('the word the maker calls the item by must be in the title: another bed, another puzzle and another sofa are other items', () => {
  const bed = { brand: 'DH International Trading Inc.', from: 'konnichiwa.ca' }, puzzle = { brand: 'All Jigsaw Puzzles', from: 'alljigsawpuzzles.co.uk' };
  for (const t of ['Haven Solid Wood Bed Frame', 'Harmony Solid Wood Bed Frame']) { assert.equal(why('Sunset Solid Wood Bed Frame', t, bed), 'own', t); assert.ok(likeness('Sunset Solid Wood Bed Frame', t, bed) < DEAL.match); }
  assert.equal(why('Sunset Solid Wood Bed Frame', 'Sunset Solid Wood Bed Frame - Queen', bed), null);
  for (const t of ['Ravensburger - Cosy Cabin - 1000 Piece Jigsaw Puzzle', 'Snowglobe — 1000 Piece Jigsaw Puzzle']) assert.equal(why('Winter Cabin 1000 Piece Jigsaw Puzzle', t, puzzle), 'own', t);
  assert.equal(why('Winter Cabin 1000 Piece Jigsaw Puzzle', 'Winter Cabin Jigsaw Puzzle 1000 Pieces', puzzle), null);
  assert.equal(why('Zeta 16 Inch Metal Platform Bed Frame', 'Garvee Heavy Duty Full Bed Frame 16 Inch Hight, Metal Platform Bed Frame', { brand: 'NapQueen', from: 'napqueensleep.com' }), 'own');
  assert.equal(why('AMADA U-Shaped Modular Sectional Sofa', 'Plume U-Shaped Modular Sectional Sofa', { brand: 'Amadahome', from: 'amadahome.com' }), 'own');
  // (since 3.235) a shop called by the kind of its goods: "chocolate" stays a word for the kind, so "shortbread" is the item's own
  const choc = ['Shortbread Milk Chocolate Lindt Lindor', { brand: 'Chocolate Emporium', from: 'instock.net' }];
  assert.equal(why(choc[0], 'Lindt Lindor Milk Chocolate 200g', choc[1]), 'own'); assert.equal(why(choc[0], 'Lindt Lindor Shortbread Milk Chocolate Truffles', choc[1]), null);
  const left = check(choc[0], choc[1].brand, choc[1].from, 7.95, [o('Lindt Lindor Shortbread Milk Chocolate Truffles', 'Merribell Confectionery', 1.95, 'EUR'), o('Lindt Lindor Milk Chocolate 200g', 'planetcandy.eu', 9.99, 'EUR')], { currency: 'EUR' });
  assert.deepEqual([left.verdict.word, left.elsewhere_found], ['no-comparison', 1], said(left)); assert.ok(!said(left).includes('planetcandy') && !left.next.some((x) => x.do === 'buy'), said(left));
});
await proof('the item under fewer or other words stays: its maker named, a model code, praise, a mark in front, whom it is for, knit and knitted', () => {
  const stays = [
    ["adidas Men's Runfalcon 6 CLOUDFOAM Running Shoes", 'Runfalcon 6 Cloudfoam Running Shoes', { brand: 'adidas', from: 'shop.example' }],
    ["Men's adidas Runfalcon 5 Running Shoes", 'Runfalcon 5 Running Shoes', { brand: '2055', from: 'shop.simon.com' }],
    ['Affordable Glass Glow 7-Day Skincare Set', 'Medicube - Glass Glow 7-Day Skincare Set', { brand: 'SHOPIFY_ME', from: 'medicube.us' }],
    ['Affordable Glass Glow 7-Day Skincare Set', 'Glass Glow 7-Day Skincare Set', { brand: 'SHOPIFY_ME', from: 'skin.example' }],
    ['LEGO Icons Tranquil Garden 10315', 'LEGO® Creator 10315-1 Tranquil Garden', { brand: 'LEGO Systems Inc.', from: 'shop.barnesandnoble.com' }],
    ['LEGO® Botanicals: Tiny Desert Garden', 'LEGO® Botanicals™: Tiny Desert Garden', { brand: 'Sourcebooks', from: 'shop.barnesandnoble.com' }],
    ['UNI Kuru Toga Mechanical Pencil', 'Kuru Toga KS Mechanical Pencil - 0.5mm', { brand: 'Mitsubishi', from: 'uprisenote.com' }],
    ['Adjustable Swivel Laptop Stand', 'Uncaged Ergonomics Swivel Laptop Stand', { brand: 'UncagedErgonomics', from: 'uncagedergonomics.com' }],
    ['Incense Sticks | Amber & Moss', 'Amber & Moss Incense from P.F. Candle Co.', { brand: 'P.F. Candle Co.', from: 'revivaliowacity.com' }],
    ['P.F. Candle Co. - Incense Sticks | Amber & Moss', 'Amber + Moss Incense Sticks', { brand: 'P.F. Candle Co.', from: 'revivaliowacity.com' }],
    ['Round Dual-Handle Cast Iron Pan', 'Lodge 10.25 Inch Cast Iron Dual Handle Pan', { brand: 'Lodge Cast Iron', from: 'kitchen.example' }],
    ['Wireless Noise Canceling Headphones WH-CH720N', 'WH-CH720N Noise Canceling Headphones', { brand: null, from: 'shop.example' }],
    ['Wool Knitted Triangle Scarf', '100% Wool Knit Triangle Scarf: Oatmeal', { brand: 'ACC-Scarf08', from: 'linticoshop.com' }],
    ['Elektrische Kinderlampe Mond', 'Lampe Mond für Kinder', { brand: null, from: 'laden.example' }],
  ];
  for (const [n, t, of] of stays) assert.equal(why(n, t, of), null, `${n} / ${t}`);
  const desk = check('Sunny Adjustable Swivel Laptop Stand Riser', 'Uncaged Ergonomics', 'desk.example', 30, [o('Uncaged Ergonomics Adjustable Swivel Laptop Stand Riser', 'A', 25), o('Adjustable Swivel Laptop Stand Riser', 'B', 20)]); assert.deepEqual(desk.elsewhere.map((x) => x.store), ['A'], 'the check hands over the brand of the page');
  // by words alone the store counts too, and only the item's own word is asked for
  assert.equal(why('Zeta Metal Platform Bed Frame', 'Metal Platform Bed Frame', { store: 'Zeta' }), null); assert.equal(why('Zeta Metal Platform Bed Frame', 'Metal Platform Bed Frame', { store: 'Garvee' }), 'own');
  assert.deepEqual(ownWords('Incense Sticks | Amber & Moss', wordsOf, [], { alone: true }), ['amber']); assert.deepEqual(ownWords('Phone Case', wordsOf), []);
});
await proof('a pack for a single piece, another colour, another sort and a child\'s size on one side are other items', () => {
  const posca = ['Uni POSCA Paint Marker, Fine Tip (PC-3M)', { brand: 'Mitsubishi Pencil Co.', from: 'shop.stlartsupply.com' }];
  assert.equal(why(posca[0], 'POSCA® PC-3M Water-Based Paint Markers, Fine Reversible Tip (0.9–1.3 mm), 16 Count Assorted Colors', posca[1]), 'pack'); assert.equal(why(posca[0], 'POSCA PC-3M Paint Marker Fine', posca[1]), null);
  assert.deepEqual([packsOf('Set of 3'), packsOf('4-Pack'), packsOf('1 Pack'), packsOf('(598 pcs)'), packsOf('12 pcs')], [[3], [4], [], [], [12]]);
  assert.equal(why('Faceted Crystal Wine Glasses', 'Viski Faceted Crystal Wine Glasses, Set of 2', { brand: 'Viski', from: 'viski.com' }), null, 'a name that speaks of several');
  assert.equal(why('Stainless Steel Cookware Set', 'Caraway Stainless Steel Cookware Set – 12 Piece', { brand: 'Caraway', from: 'carawayhome.com' }), null);
  const hoka = ["WOMEN'S HOKA CLIFTON 9 | WHITE / WHITE", { brand: 'HOKA', from: 'randysshoes.com' }];
  assert.deepEqual(["HOKA Clifton 9 Women's Black/White", "Women's Clifton 9 - Cosmic Grey/White", "Women's Clifton 9", 'Hoka Clifton 9 White'].map((t) => why(hoka[0], t, hoka[1])), ['colour', 'colour', null, null]);
  assert.equal(why('Pilot Metropolitan Fountain Pen - Black Plain', 'Pilot Metropolitan (MR) Fountain Pen - Black Lacquer with Silver Trim', { brand: 'Pilot', from: 'gouletpens.com' }), null, 'a trim is no colour');
  assert.equal(why('Iron Ranger Boots Black', 'Red Wing Iron Ranger Boots Black', { brand: 'Red Wing', from: 'boots.example' }), null, 'nor is a colour in the maker\'s name');
  assert.equal(why('Wool Socks Gray', 'Wool Socks Grey'), null);
  // (since 3.235) lilac is a colour; lavender, also a scent, is not read as one
  const brush = ['Oral-B Pro 300 Toothbrush (Lilac)', { brand: 'Oral-B', from: 'jbhifi.co.nz' }];
  assert.deepEqual(['Oral-B Pro 300 Clean Power ToothBrush Black', 'Oral-B Pro 300 Toothbrush Lilac', 'Oral-B Pro 300 Toothbrush'].map((t) => why(brush[0], t, brush[1])), ['colour', null, null]);
  assert.equal(why('Nora Soap Lavender', 'Nora Lavender Soap Purple', { brand: 'Nora' }), null);
  const fluid = ['La Roche-Posay Anthelios UVmune 400 Invisible Fluid SPF 50+', { brand: 'La Roche Posay', from: 'shop.example' }];
  assert.equal(why(fluid[0], 'La Roche-Posay Anthelios UVMUNE 400 Fragrance-Free Fluid SPF 50+', fluid[1]), 'sort'); assert.equal(why('Nora Soy Candle, Unscented', 'Nora Soy Candle, fragrance-free'), null);
  const nb = ['New Balance 9060 Raincloud Slate Grey (PS)', { brand: 'New Balance', from: 'wstnd.com' }];
  assert.equal(why(nb[0], 'New Balance 9060 Raincloud/Slate Grey', nb[1]), 'child'); assert.equal(why(nb[0], 'New Balance 9060 Slate Grey Raincloud (PS)', nb[1]), null); assert.equal(why('Persona PS5 Game', 'Persona Game PS5'), null);
});
await proof('a title that counts up a word of the name is a later generation: not the item, and no measure for a caution about the shop that sells the earlier one', () => {
  const rise = 'adidas Supernova Rise Mens Running Shoes - White';
  for (const [n, t] of [[rise, 'adidas Supernova Rise 3 Mens Running Shoes - White'], [rise, "adidas | Men's Supernova Rise 3 Running Shoes - Ftwr White"], ['Sonos Roam', 'Sonos Roam 2 Portable Speaker'], ['HyperX Cloud Headset', 'HyperX Cloud II Gaming Headset'], ['PlayStation Controller', 'PlayStation 5 Controller'], ['Samsung Galaxy Buds', 'Samsung Galaxy Buds2'], ['Nora Bottle 16 oz', 'Nora 2 Bottle 16 oz']]) assert.equal(why(n, t, { brand: 'Any' }), 'later', `${n} / ${t}`);
  for (const [n, t] of [[rise, 'adidas Supernova Rise Mens Running Shoes - White'], ['HOKA Clifton 9', 'HOKA Clifton 9 Shoes'], ['HyperX Cloud III', 'HyperX Cloud 3'], ['Nora Kids Bike Helmet', 'Nora 3-8 Years Kids Bike Helmet'], ['Wool Socks', 'Wool Socks Size 9'], ['Nora Wool Socks', 'Nora Wool Socks 8'], ['Nora Baby Romper', 'Nora 6 Months Baby Romper'], ['Nora Charger', 'Nora 3-in-1 Charger'], ['Nora Charger', 'Nora 3 in 1 Charger'], ['Nora Serum', 'Nora 2.5 oz Serum'], ['Nora Tent', 'Nora 4-Person Tent'], ['Nora Dresser', 'Nora 6 Drawer Dresser'], ['Nora Boots', 'Boots Nora - 8'], ['Nora Boots', 'Boots by Nora, 8'], ['Nora WH-720 Headset', 'Nora 2 WH-720 Headset']]) assert.equal(why(n, t, { brand: 'Any' }), null, `${n} / ${t}`);
  const shops = ['Heat Check', 'ELVORA', 'Hightop Collective'].map((s) => o('adidas Supernova Rise 3 Mens Running Shoes - White', s, 170, 'GBP'));
  const r = check(rise, 'adidas', 'startfitness.co.uk', 49.9, shops, { currency: 'GBP' }); assert.ok(!('store_risk' in r), JSON.stringify(r.store_risk)); assert.deepEqual([r.verdict.word, r.elsewhere_found], ['no-comparison', 0]);
  const same = check(rise, 'adidas', 'startfitness.co.uk', 49.9, shops.map((x) => ({ ...x, title: rise })), { currency: 'GBP' }); assert.ok(same.store_risk, 'beside the same shoe the caution stands');
});
await proof('a number written out is a number, and a trade mark sign is no letter', () => {
  assert.ok(likeness('Ten Heirloom Vegetable Seed Varieties', '15 Varieties, Heirloom Vegetable Garden Seed Kit, Organic, Non Gmo') < DEAL.match); assert.ok(likeness('Heirloom Vegetable Seed Kit, Ten Varieties', 'Heirloom Vegetable Seed Kit 15 Varieties') < DEAL.match); assert.equal(likeness('Seed Kit, Ten Varieties', 'Seed Kit 10 Varieties'), 1); assert.equal(likeness('Six Gun Grill Seasoning', 'SIX GUN GRILL SEASONING'), 1);
  assert.deepEqual(wordsOf('Botanicals™ LEGO®'), ['botanicals', 'lego']);
});

console.log('shop');
const harness = () => check('Cherry Blossom Dog Harness', 'Pawsonify', 'pawsonify.com', 10, [o('Cherry Blossoms Dog Harness', 'Up Country Inc', 31), o('Cherry Blossom Dog Harness', 'Pink Pups', 33), o('Cherry Blossom Dog Harness & Leash', 'Beast & Buckle', 19.99)]);
await proof('the maker\'s own shop bears no public caution because other makers\' goods cost more; the gap and the doubt are said', () => {
  const r = harness(); assert.ok(!('store_risk' in r), JSON.stringify(r.store_risk)); assert.equal(r.maker_unnamed, 'Pawsonify'); assert.equal(r.elsewhere_found, 3);
  assert.ok(said(r).includes('This page has the lowest price of 4 offers under a like name found in USD.'), said(r));
  assert.ok(said(r).includes("None of the other offers names Pawsonify, the maker this page states, so they may be other makers' items: open one before you take it for the same. This page's price stands 60.8 % below their median (25.49 USD); should they be the same item, look at this store first."), said(r));
  const near = check('Cherry Blossom Dog Harness', 'Pawsonify', 'pawsonify.com', 30, [o('Cherry Blossoms Dog Harness', 'Up Country Inc', 24), o('Cherry Blossom Dog Harness', 'Pink Pups', 33)]);
  assert.ok(said(near).includes('1 other store lists an item under a like name for less') && !said(near).includes('below their median')); assert.ok(near.next.find((x) => x.do === 'buy').note.startsWith('open it first and see whether it is the same item; '));
});
await proof('a shop that is none keeps its caution: a model with a number, a maker the offers share, a known maker, or a brand that is not the address', () => {
  const far = (name, brand, host, title) => check(name, brand, host, 30, ['A Shoes', 'B Shoes', 'C Shoes'].map((s, i) => o(title, s, 140 + i)));
  assert.ok(far('HOKA Clifton 9', 'cheapkicks', 'cheapkicks.shop', 'HOKA Clifton 9').store_risk, 'a model number');
  assert.ok(far('Quencher Tumbler', 'cheapkicks', 'cheapkicks.shop', 'Stanley Quencher Tumbler').store_risk, 'the offers name one maker');
  assert.ok(far('Nike Blazer Sneakers', 'cheapkicks', 'cheapkicks.shop', 'Nike Blazer Sneakers').store_risk, 'a known maker');
  assert.ok(far('Quencher Tumbler', 'Stanley', 'cheapkicks.shop', 'Quencher Tumbler').store_risk, 'a brand that is not the shop\'s own');
  const h = { brand: 'Pawsonify', from: 'pawsonify.com' }; assert.ok(likelyOthers('Dog Harness Cherry', h, [o('Cherry Dog Harness', 'A', 9)], wordsOf)); assert.ok(!likelyOthers('Dog Harness Cherry', h, [o('Pawsonify Cherry Dog Harness', 'A', 9)], wordsOf)); assert.ok(!likelyOthers('Dog Harness Cherry', h, [], wordsOf));
  // (since 3.234) a word of two offers among eight is an adjective, not the maker they all come from: a candle of DUSK, 17 Dec 2026
  const d = { brand: 'DUSK', from: 'dusk.com' }, eight = (word, k) => ['Aery', 'Bramley', 'Corrie', 'Dorset', 'Eden', 'Fenwick', 'Gower', 'Hythe'].map((s, i) => o(`${i < k ? word : s} Basil Lime Mandarin Candle`, `Shop ${s}`, 20 + i)), alike = (word, k, n = 8) => likelyOthers('Basil, Lime and Mandarin Candle', d, eight(word, k).slice(0, n), wordsOf);
  assert.deepEqual([alike('Luxury', 2), alike('Luxury', 3), alike('Neom', 1, 2), alike('Neom', 1, 1)], [true, true, true, true]); assert.deepEqual([alike('Neom', 4), alike('Neom', 8), alike('Neom', 2, 4), alike('Neom', 2, 3), alike('Neom', 2, 2)], [false, false, false, false, false]);
});

console.log('verdict');
const sold = () => check('New Balance 9060 Raincloud Slate Grey (PS)', 'New Balance', 'wstnd.com', 114.99, [o('New Balance 9060 Slate Grey Raincloud (PS)', 'doggysneakers', 185, 'EUR'), o('New Balance 9060 Slate Grey Raincloud', 'Phaze Sneakers', 117.9, 'EUR')], { currency: 'EUR', stock: 'OutOfStock' });
await proof('a page out of stock is not told as the lowest price: the lowest one in stock is the cheapest, with its step to buy', () => {
  const r = sold(); assert.deepEqual([r.verdict.word, r.elsewhere_found, r.cheapest.where, r.cheapest.store, r.cheapest.price], ['lowest-found', 1, 'another store', 'doggysneakers', 185]);
  assert.ok(said(r).includes('This page shows the lowest price of 2 offers found in EUR, but it is out of stock: the lowest price in stock is 185 EUR at doggysneakers.'), said(r)); assert.equal(r.next.find((x) => x.do === 'buy').at, 'https://doggysneakers.example/cart');
  const there = check('Trail Runner 3', 'Example', 'runner.example', 50, [o('Trail Runner 3', 'A', 60), o('Trail Runner 3', 'B', 61)]); assert.equal(there.cheapest.where, 'this page'); assert.ok(said(there).includes('This page has the lowest price of 3 matching offers found in USD.'));
});
await proof('the price of the lowest variant is not told as the lowest for the same version', () => {
  const r = check('Bambu Lab P1S 3D Printer', 'Bambu Lab', 'uk.store.bambulab.com', null, [o('Bambu Lab P1S 3D Printer', 'Bambu Lab UK', 669, 'GBP')], { currency: 'GBP', low: 299 });
  assert.ok(said(r).includes('Its lowest variant costs less than the one other offer found under a like name in GBP; whether that is the same version was not compared.'), said(r)); assert.ok(!said(r).includes('lowest price of'));
});
await proof('one shop under three addresses is one store', () => {
  const p = '/products/110442-1d', r = check('Brooks Ghost 17 Mens Running Shoes - Black', 'Brooks', 'startfitness.co.uk', 99, [...['bargains', 'exchange', 'co'].map((e, i) => o('Brooks Ghost 17 Mens Running Shoes', `Athletekits - ${'ACE'[i]}`, 73.49, 'GBP', `athletekits.${e}`, p)), o('Brooks Ghost 17 Mens Running Shoes', 'Bog Dog Running', 68.48, 'GBP')], { currency: 'GBP' });
  assert.deepEqual([r.elsewhere_found, r.elsewhere.length, r.median.of], [2, 2, 3]); assert.ok(said(r).includes('2 other stores list the same item for less'), said(r));
  const two = check('Trail Runner 3', 'Example', 'runner.example', 99, [o('Trail Runner 3', 'A', 80, 'USD', 'a.example', p), o('Trail Runner 3', 'B', 80, 'USD', 'b.example', p)]); assert.equal(two.elsewhere_found, 2, 'the same path at two shops is no chain');
});
await proof('an offer at the page\'s own price bears no caution the page does not bear; one below it still does, and so does one beside a page under a caution', () => {
  const T = 'Adventures with Fiona', at = (price, ...low) => check(T, 'Zondervan', 'books.example', price, [...low.map((x, i) => o(T, `Low ${i}`, x)), ...[17.5, 18, 18.5, 19].map((x, i) => o(T, `Shop ${i}`, x))]);
  assert.equal(at(11.89, 11.89).elsewhere[0].caution, undefined); assert.ok(at(11.89, 11.5).elsewhere[0].caution);
  const r = at(5, 5.5); assert.ok(r.store_risk && r.elsewhere[0].caution);
});

console.log('words');
await proof('the sentence for a person says it: out of stock, the lowest variant, and a maker no offer names', () => {
  const line = (r) => dealLineFields(r, { day: '2026-12-17' }).for_your_person;
  const a = line(sold()); assert.ok(a.includes('costs 114.99 EUR at wstnd.com, out of stock there. The lowest price in stock is 185 EUR at doggysneakers (1 other store compared).') && !a.includes('That is the lowest price'), a);
  const b = line(harness()); assert.ok(b.includes("That is the lowest price found; 3 other stores with an item under a like name were compared. None of them names Pawsonify, the maker the page states, so they may be other makers' items."), b);
  const c = line(check('Bambu Lab P1S 3D Printer', 'Bambu Lab', 'uk.store.bambulab.com', null, [o('Bambu Lab P1S 3D Printer', 'Bambu Lab UK', 669, 'GBP')], { currency: 'GBP', low: 299 })); assert.ok(c.includes('costs from 299 GBP') && c.includes('That is the price of its lowest variant, below the only other offer under a like name; whether it is the same version was not compared.'), c);
  const d = line(check('Cherry Blossom Dog Harness', 'Pawsonify', 'pawsonify.com', 30, [o('Cherry Blossom Dog Harness', 'Pink Pups', 24), o('Cherry Blossoms Dog Harness', 'Up Country Inc', 33)])); assert.ok(d.includes('The lowest price found under a like name is 24 USD at Pink Pups') && d.includes('None of them names Pawsonify'), d);
});
await proof('the open record keeps it, the gift shelves read no caution into it, and a shared check names no page out of stock the lowest', () => {
  const rec = (r) => recordOf(r, { id: 'a'.repeat(16), at: '2026-12-17T05:00:00.000Z' }), p = rec(harness()), s = rec(sold());
  assert.equal(p.maker_unnamed, 'Pawsonify'); assert.equal(storeRiskOfRecord(p), null); assert.ok(storeRiskOfRecord({ ...p, maker_unnamed: undefined }), 'without the mark the median would count');
  assert.equal(recordSays(s), 'out of stock'); assert.ok(recordLead(s).includes('this page was out of stock; the lowest price in stock was 185 EUR at doggysneakers.'), recordLead(s)); assert.ok(!('maker_unnamed' in s));
  assert.ok(shareTitle(sold()).endsWith('out of stock, 2 stores checked'), shareTitle(sold())); assert.ok(shareTitle(harness()).endsWith('lowest of 4 stores checked'));
});

console.log(`\n${passed} proofs held${failed ? `, ${failed} FAILED` : ''}`);
let missed = 0;
if (!process.argv.includes('--no-controls') && !failed) {
  const L = 'node/sameitem.mjs', M = 'node/deal.mjs', BREAK = [
    ['the own word not asked for', L, "? null : 'own';", '? null : null;'],
    ['what stands before the own word not asked for', L, 'w.slice(alone ? at : 0, at + 1)', 'w.slice(at, at + 1)'],
    ['a maker named does not help', L, 'return namedMaker({ brand, from }, { title, store, host }, wordsOf) ? null', 'return false ? null'],
    ['a maker of kinds only helps', L, '.filter((m) => wordsOf(m).some((w) => !kinds.has(single(w)) && !PRAISE.has(w)))', ".filter(Boolean).map((m) => m.split(' ').at(-1))"],
    ['a maker written in one word not found', L, " || (m.length > 5 && letters(offer?.title).replace(/ /g, '').includes(m.replace(/ /g, '')))", ''],
    ['the kind of goods in a maker\'s name needed', L, 'while (head.length > 1 && kinds.has(single(head.at(-1)))) head.pop();', ''],
    ['the whole name of a maker not read', L, "if (whole.includes(' ') &&", 'if (false &&'],
    ['a word for the kind lost with the maker\'s name', L, 'if (!all.some((x) => kinds.has(x)))', 'if (!w.some((x) => kinds.has(x)))'],
    ['a word for the kind in the maker\'s name asked for', L, 'w = all.filter((x) => !mine.has(x));', 'w = all.filter((x) => !mine.has(x) || kinds.has(x));'],
    ['a model code does not help', L, 'if (coded(name)) return [];', ''],
    ['praise taken for the own word', L, ' && !PRAISE.has(x) && !COMPANY', ' && !COMPANY'],
    ['a mark in front taken for the own word', L, '[...makers, markOf(name), ', '[...makers, '],
    ['a known maker taken for the own word', L, "knownMaker(name)?.name || ''", "''"],
    ['knit is not knitted', L, "replace(/(?:ed|en|ing)$/, '')", "replace(/(?:zz)$/, '')"],
    ['a name in another language held to its first word', L, 'if (!all.some((x) => kinds.has(x))) return [];', ''],
    ['the store not read when asked by words', L, '...(brand || from ? [] : wordsOf(store))', ''],
    ['a pack taken for one piece', L, "return 'pack';", ';'],
    ['the pieces of a building set counted as a pack', L, '|| Number(m[1]) <= 48', '|| true'],
    ['several taken for one', L, '!several(name) && ', ''],
    ['lilac is no colour', L, ' lilac turquoise teal burgundy', ''],
    ['a scent read as a colour', L, ' lilac turquoise teal burgundy', ' lilac turquoise teal burgundy lavender'],
    ['another colour taken for the item', L, "return 'colour';", ';'],
    ['a colour in the maker\'s name counted', L, '.filter((c) => !maker.has(c))', ''],
    ['another sort taken for the item', L, "return 'sort';", ';'],
    ['a child\'s size taken for an adult\'s', L, "return 'child';", ';'],
    ['a later generation taken for the item', L, "return 'later';", ';'],
    ['a Roman numeral is no generation', L, 'const numberOf = (w) => ROMAN[w] || ', 'const numberOf = (w) => '],
    ['a digit on its word is none', L, ".replace(/(?<![\\p{L}\\p{N}-])(\\p{L}{3,})([2-9])(?![\\p{L}\\p{N}])/gu, '$1 $2')", ''],
    ['a count after a kind of product taken for a generation', L, '!kinds.has(single(w[i - 1])) && !BEFORE', '!BEFORE'],
    ['a number that counts a part taken for a generation', L, ' && !COUNTS.has(w[i + 1]));', ');'],
    ['a range or a fraction taken for a generation', L, ".replace(/(\\d)\\s*[-–—+.x×]\\s*(?=\\d)/g, '$1~')", ''],
    ['a separator not read', L, ".replace(/\\s[-–—]\\s|[|,;:/()[\\]]/g, ' | ')", ''],
    ['a name with a number of its own held to it', L, '(/\\d/.test(w) && !COUNTS.has(n[i + 1]) && !UNITS.test(w))', 'false'],
    ['a size in the name taken for a number of its own', L, ' && !COUNTS.has(n[i + 1]) && !UNITS.test(w))', ')'],
    ['ten is only a word', M, 'COUNTED[w] || ', ''],
    ['a trade mark sign read as letters', M, ".replace(/[®™©℠]/g, ' ')", ''],
    ['the rules not asked', M, ' || anotherItem(name, title, of, wordsOf)', ''],
    ['the page\'s brand not handed over', M, ", brand: product?.brand || '' }", ' }'],
    ['other makers\' goods as proof against a shop', M, '&& !unnamed ? median : null', '? median : null'],
    ['a model number does not matter for a shop', L, " || /\\d/.test(String(name || '')) || !String(from", ' || !String(from'],
    ['a maker the offers share does not matter', L, 'return !Object.values(more).some((n) => n > 1 && n >= offers.length / 2);', 'return true;'],
    ['a word of two offers among eight taken for the maker', L, ' && n >= offers.length / 2', ''],
    ['one offer alone names the maker of two', L, 'n > 1 && n >= offers', 'n >= offers'],
    ['a known maker does not matter for a shop', M, '!knownMaker(name) && likelyOthers', 'likelyOthers'],
    ['any shop taken for the maker\'s own', L, ".replace(/[^a-z0-9]/g, '').includes(tight)) return false;", ".replace(/[^a-z0-9]/g, '').includes('')) return false;"],
    ['the gap of such a page not said', M, 'price <= median * (1 - DEAL.lone / 100) ? `', 'false ? `'],
    ['a page out of stock the lowest', M, 'pageStock === false && plain ? offerOf(plain)', 'false ? offerOf(plain)'],
    ['the lowest variant told as the same version', M, 'else if (from) said(`Its lowest', 'else if (false) said(`Its lowest'],
    ['one shop counted three times', M, 'if (k && shops.has(k)) return false;', ''],
    ['the same path at two shops taken for a chain', M, '`${labelOf(o.host)} ${new URL(o.url).pathname} ${o.price}`', '`${new URL(o.url).pathname} ${o.price}`'],
    ['a caution at the page\'s own price', M, 'if (o.price >= price) delete o.caution;', ';'],
    ['no caution beside a page under one', M, 'cur === want && !risk) for', 'cur === want) for'],
    ['a person told that a page out of stock is the lowest', 'node/dealnext.mjs', "if (word === 'lowest-found' && r?.cheapest?.where === 'another store' &&", 'if (false &&'],
    ['a person not told of the maker', 'node/dealnext.mjs', 'const unsure = r?.maker_unnamed ?', 'const unsure = false ?'],
    ['the lowest variant told to a person as the lowest', 'node/dealnext.mjs', "if (word === 'lowest-found' && r?.product?.price_is)", 'if (false)'],
    ['the record without the maker', 'node/seen.mjs', '...(ans.maker_unnamed ? { maker_unnamed: ans.maker_unnamed } : {}), ', ''],
    ['the record of a page out of stock', 'node/seen.mjs', "rec?.verdict?.word === 'lowest-found' && rec?.product?.in_stock === false", 'false'],
    ['the gift shelves hold the median against it', 'node/storerisk.mjs', '!rec.maker_unnamed && ', ''],
    ['a shared check out of stock', 'node/dealpage.mjs', "word === 'lowest-found' && x.cheapest?.where === 'another store' ?", 'false ?'],
  ];
  let caught = 0;
  for (const [name, f, from, to] of BREAK) {
    const d = mkdtempSync(join(tmpdir(), 'mare-same-ctl-'));
    try {
      for (const x of ['node', 'config', 'site', 'package.json']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d, x), { recursive: true });
      mkdirSync(join(d, 'tools')); cpSync(join(ROOT, 'tools/sameitem-proof.mjs'), join(d, 'tools/sameitem-proof.mjs')); if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d, 'node_modules'));
      const fp = join(d, f), txt = readFileSync(fp, 'utf8');
      if (txt.split(from).length !== 2) { missed++; console.log(`  FAIL control "${name}": the line to break stands ${txt.split(from).length - 1} times in ${f}`); continue; }
      writeFileSync(fp, txt.replace(from, () => to));
      const r = spawnSync(process.execPath, [join(d, 'tools/sameitem-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000 }), broke = (`${r.stdout}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke})`); } else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status}) ${String(r.stderr).slice(0, 200)}`); }
    } finally { try { rmSync(d, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${BREAK.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
