// Mare Liberum · need pages: one page per buying need, with live offers from the stores of the sea.
// A person tells an assistant "find me X". The assistant searches the web. This is the page it finds: products with price,
// stock and buy link, live from the stores, and the way into the sea for the agent itself.
import { dealFirst } from './pages.mjs';
import { buyNextHtml, offerCheckHtml } from './buycheck.mjs';
import { buyLineLd } from './buyline.mjs';
const GROUPS = {
  'Shoes & clothing': `running shoes;women's running shoes;men's running shoes;trail running shoes;sneakers;white sneakers;hiking boots;waterproof hiking boots;chelsea boots;sandals;slippers;dress shoes;loafers;
winter jacket;down jacket;rain jacket;fleece jacket;denim jacket;hoodie;sweatshirt;t-shirt;organic cotton t-shirt;linen shirt;flannel shirt;jeans;chinos;cargo pants;dress;summer dress;
swimwear;bikini;lingerie;underwear;merino wool socks;socks;yoga pants;leggings;sports bra;running shorts;cycling jersey;compression socks;sportswear;suit;tie;
cashmere sweater;wool sweater;cardigan;beanie;hat;baseball cap;scarf;gloves;streetwear;vintage clothing;workwear;scrubs;pajamas`,
  'Bags & accessories': `sunglasses;watch;minimalist watch;leather watch strap;necklace;gold necklace;earrings;silver earrings;pearl earrings;ring;engagement ring;wedding band;bracelet;
handbag;tote bag;crossbody bag;backpack;laptop backpack;wallet;leather wallet;minimalist wallet;luggage;carry-on suitcase;belt;leather belt;keychain`,
  'Electronics': `headphones;noise cancelling headphones;earbuds;wireless earbuds;bluetooth speaker;phone case;iphone case;charger;wireless charger;magsafe charger;power bank;usb c cable;usb c hub;
laptop sleeve;laptop stand;mechanical keyboard;mouse;monitor;webcam;microphone;ring light;phone tripod;camera;camera lens;camera bag;drone;smart watch;apple watch band;fitness tracker;
gaming controller;gaming headset;video game;e-reader;tablet case;smart plug;led strip lights;security camera;robot vacuum;air purifier;humidifier`,
  'Home & living': `sofa;office chair;ergonomic chair;desk;standing desk;bed frame;mattress;pillow;silk pillowcase;bedding;linen bedding;duvet;weighted blanket;throw blanket;throw pillow;towel;bath towel set;
bath mat;shower curtain;rug;rug runner;curtains;lamp;floor lamp;ceiling light;candle;scented candle;beeswax candle;soy candle;vase;wall art;poster;mirror;storage box;shelf;
plant pot;artificial plant;doormat;clock;picture frame;desk organizer`,
  'Kitchen': `coffee maker;espresso machine;coffee grinder;pour over coffee;cold brew coffee maker;french press;kettle;tea kettle;blender;air fryer;rice cooker;knife set;japanese knife;
cutting board;cookware;frying pan;cast iron skillet;dutch oven;baking sheet;mixing bowl;water bottle;insulated water bottle;lunch box;tumbler;travel mug;mug;wine glasses;whisky glass;
reusable straws;beeswax wraps;food storage containers`,
  'Food & drink': `coffee beans;organic coffee beans;decaf coffee;espresso beans;tea;loose leaf tea;herbal tea;green tea;matcha;ceremonial matcha;chai;chocolate;dark chocolate;snacks;
healthy snacks;jerky;granola;hot sauce;olive oil;spices;honey;maple syrup;protein powder;vegan protein powder;protein bars;supplements;vitamins;magnesium;collagen;electrolytes;
energy drink;kombucha;wine;natural wine;craft beer;non alcoholic beer;gift basket`,
  'Beauty & care': `skincare;moisturizer;face serum;vitamin c serum;retinol serum;sunscreen;mineral sunscreen;cleanser;face mask;lip balm;body lotion;shampoo;shampoo bar;conditioner;hair oil;
hair mask;dry shampoo;perfume;cologne;makeup;lipstick;mascara;foundation;nail polish;press on nails;beard oil;beard trimmer;razor;safety razor;electric toothbrush;toothbrush;
toothpaste tablets;natural deodorant;soap;bath bombs;body scrub;essential oils;diffuser;massage gun`,
  'Pets': `dog food;grain free dog food;dog treats;dog toy;dog collar;dog leash;dog harness;dog bed;orthopedic dog bed;cat food;cat toy;cat litter;cat tree;cat bed;pet carrier;aquarium;bird feeder`,
  'Baby & kids': `baby clothes;organic baby clothes;stroller;diapers;baby carrier;baby toy;baby blanket;kids shoes;kids backpack;wooden toys;lego;plush toy;toy car;doll;puzzle;board game;
kids books;art supplies for kids`,
  'Sports & outdoor': `bike;e-bike;bike helmet;bike light;bike saddle;skateboard;surfboard;wetsuit;snowboard;ski;ski goggles;tent;sleeping bag;camping stove;camping chair;hammock;headlamp;
fishing rod;golf balls;golf club;tennis racket;pickleball paddle;yoga mat;dumbbells;kettlebell;resistance bands;climbing shoes;running vest;hydration pack;marathon gel;
gym bag;jump rope;foam roller`,
  'Music, books & hobbies': `guitar;guitar strings;guitar pedal;ukulele;drum sticks;piano keyboard;vinyl record;turntable;studio headphones;books;cookbook;comic;notebook;planner;fountain pen;pencil;
markers;art supplies;paint brushes;canvas;watercolor paint;sewing;yarn;knitting needles;embroidery kit;stickers;greeting cards;puzzle 1000 pieces;tarot cards;crystals;incense`,
  'Garden & tools': `tools;drill;screwdriver;tool set;garden hose;seeds;vegetable seeds;fertilizer;raised garden bed;lawn mower;grill;bbq sauce;outdoor lights;car accessories;car phone mount;
motorcycle helmet;flashlight;multitool`,
  'Gifts': `gift card;gift box;gifts for him;gifts for her;gifts for dad;gifts for mom;personalized gift;custom jewelry;birthday gift;anniversary gift;housewarming gift;christmas gift`,
};
const split = (s) => s.split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
export const NEED_GROUPS = Object.fromEntries(Object.entries(GROUPS).map(([g, s]) => [g, [...new Set(split(s))]]));
export const NEEDS = [...new Set(Object.values(NEED_GROUPS).flat())];
const GROUP_OF = new Map(Object.entries(NEED_GROUPS).flatMap(([g, list]) => list.map((n) => [n, g])));

export const slugOf = (need) => String(need).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const BY_SLUG = new Map(NEEDS.map((n) => [slugOf(n), n]));
export const needOf = (slug) => BY_SLUG.get(slug) || null;
export const groupOf = (need) => GROUP_OF.get(need) || null;
export function related(need, n = 12) {
  const g = groupOf(need), list = g ? NEED_GROUPS[g] : NEEDS, i = list.indexOf(need);
  return [...list.slice(i + 1), ...list.slice(0, Math.max(0, i))].filter((x) => x !== need).slice(0, n);
}
export const COUNTRIES = ['US', 'GB', 'DE', 'FR', 'CA', 'AU', 'NL', 'ES', 'IT', 'JP'];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const title = (s) => String(s).replace(/(^|\s)\p{Ll}/gu, (m) => m.toUpperCase());
const fmt = (p) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: p.currency, maximumFractionDigits: Number.isInteger(p.price) ? 0 : 2 }).format(p.price); } catch { return `${p.price} ${p.currency}`; } };
const STYLE = `body{margin:0;background:#04101c;color:#eaf4ff;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}main{max-width:820px;margin:0 auto;padding:28px 18px 56px}
h1{font-size:clamp(1.6rem,5vw,2.4rem);line-height:1.15;margin:6px 0 10px}h2{font-size:1.2rem;margin:30px 0 10px}p{color:#a9c2da}a{color:#7fd4ff}
ol.offers{list-style:none;padding:0;margin:16px 0;display:grid;gap:10px}ol.offers li{background:#071626;border:1px solid #1d3550;border-radius:10px;padding:12px 14px;display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:start}
.t{font-weight:600;overflow-wrap:anywhere}.t a{color:#eaf4ff;text-decoration:none}.t a:hover{text-decoration:underline}.pr{font-weight:700;white-space:nowrap;text-align:right}.meta{color:#a9c2da;font-size:.9rem;grid-column:1/-1}
.buy{display:inline-block;margin-top:6px;padding:4px 10px;border-radius:6px;background:#0f3a5c;color:#eaf4ff;text-decoration:none;font-size:.9rem}.buy:hover{background:#15507e}
.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.chips a{display:inline-block;padding:4px 10px;border:1px solid #1d3550;border-radius:999px;text-decoration:none;font-size:.92rem}
code,pre{background:#071626;border:1px solid #1d3550;border-radius:6px;padding:2px 6px;font-size:.88rem;overflow-wrap:anywhere}pre{padding:12px 14px;overflow-x:auto;white-space:pre-wrap}
small{color:#7f9bb6}.pick{background:#0a2236;border:1px solid #1f5a86;border-radius:10px;padding:12px 14px;color:#eaf4ff}`;
const head = (t, d, canon, extra = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title><meta name="description" content="${esc(d)}"><link rel="canonical" href="${esc(canon)}">${extra}<style>${STYLE}</style></head>`;
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

// what the current saw over time: a line of prices, drawn without script
function spark(h) {
  const pts = (h || []).filter((x) => Number.isFinite(x.price)); if (pts.length < 2) return '';
  const cur = pts[pts.length - 1].currency, v = pts.filter((x) => x.currency === cur).map((x) => x.price); if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), w = 240, hh = 40, k = (i) => Math.round((i / (v.length - 1)) * w), y = (p) => Math.round(hh - 4 - ((p - lo) / (hi - lo || 1)) * (hh - 8));
  return `<svg width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}" role="img" aria-label="price of the pick over time"><polyline fill="none" stroke="#7fd3ff" stroke-width="2" points="${v.map((p, i) => `${k(i)},${y(p)}`).join(' ')}"/></svg>`;
}
// cm (node/commission.mjs, only where the operator turned commissions on): the address a person clicks for a shop that pays
// the sea a commission (a /via/ address: the commission is added when the person's browser opens it, so a crawler never
// meets a commission link), or null. Such a link says rel="sponsored" and carries the marker; the page says the rule
// (since 3.85) the free deal check right after the heading of every buy page: ChatGPT search reads /buy, and an assistant
// that can only open a link meets, in the first lines, what it can do before its person buys. The call is the one of
// /earn and /about (node/pages.mjs), never a paid door
// (since 3.133) the marks a store or checkout link of a buy page carries so that a click on it can be counted (node/dealout.mjs,
// door buy): the store's host, the link's place in the list (1 the first offer), the button on top, a checkout link. They stand
// before the address, so that the address, its rel and the words of a link that pays read as before
const outHost = (u) => { try { const h = new URL(String(u)).hostname.toLowerCase().replace(/^www\./, ''); return /^[a-z0-9.-]{3,120}$/.test(h) ? h : ''; } catch { return ''; } };
const outMark = (u, rank, { top = false, checkout = false } = {}) => { const h = outHost(u); return h ? ` data-out="${esc(h)}" data-rank="${Number(rank) || 0}"${top ? ' data-top="1"' : ''}${checkout ? ' data-kind="checkout"' : ''}` : ''; };
const dealLine = (base) => `<p id="deal-first">Before you buy one of these, check its price for free: <code>${esc(dealFirst(base).call)}</code> (the same item at other stores, too-cheap warnings, an open price record).</p>`;
// (since 3.133) step: the one button node/core.mjs chose (node/buystep.mjs), linked the way the offer is linked in the list;
// beacon: the line that counts a click on a marked link
// (since 3.155) line: the dated first sentence node/core.mjs made (node/buyline.mjs): it opens the first paragraph, the meta and
// og descriptions, the title and the ItemList, and a WebPage in the JSON-LD carries the time the catalog was read
export function buyPage({ need, slug, products, stores, country, base, at, decision, history = [], next = null, cm = null, cmMark = '', cmRule = '', step = null, beacon = '', line = null }) {
  // (an offer that already pays through its catalog, promoted with a rate of its own, keeps its link as it is)
  // (cm gives { href, note }: a /via/ address, or for a rule handed out only directly, Amazon's, the visible tagged link, with the
  // sentence that network asks for beside it)
  const go = (u, p, rel = 'nofollow noopener') => { const v = cm && u && !p?.promoted && typeof p?.commission !== 'number' ? cm(u) : null; return v ? { href: v.href, rel: 'sponsored nofollow noopener', mark: ` ${cmMark}${v.note ? ` <small class="cm-note">${esc(v.note)}</small>` : ''}` } : { href: u, rel, mark: '' }; };
  let marked = 0; const seen = (l) => { if (l.mark) marked++; return l; };
  const canon = `${base}/buy/${slug}`, n = products.length, shops = new Set(products.map((p) => p.storeHost)).size;
  // (since 3.222) "from" is the lowest price in the currency of the dated sentence, else of the first offer: one offer in Canadian
  // dollars on top had the page say "from CA$1,249" over offers from $54.99
  const T = title(need), cur = String(line?.pick?.currency || products[0]?.currency || '').toUpperCase(), cheapest = products.filter((p) => String(p.currency || '').toUpperCase() === cur).reduce((a, b) => (a && a.price <= b.price ? a : b), null);
  const desc = (line?.line ? `${line.line} ` : '') + (n ? `${T}: ${n} live offers from ${shops} independent stores${cheapest ? `, from ${fmt(cheapest)}` : ''}. Prices, stock and buy links read live from the stores. For people and their shopping agents.`
    : `${T} in Mare Liberum, the open sea for shopping agents. Call your need and get stores, products and routes that worked.`);
  const askUrl = `${base}/ask?${new URLSearchParams({ need, kind: 'merchant', ...(country ? { region: country } : {}) })}`;
  const items = products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Product', name: p.title, ...(p.url ? { url: p.url } : {}),
    offers: { '@type': 'Offer', price: p.price, priceCurrency: p.currency, availability: p.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', ...(p.url ? { url: p.url } : {}),
      seller: { '@type': 'Organization', name: p.store, ...(p.storeUrl ? { url: p.storeUrl } : {}) } } } }));
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Mare Liberum', item: `${base}/` },
    { '@type': 'ListItem', position: 2, name: 'Buy', item: `${base}/buy` }, { '@type': 'ListItem', position: 3, name: T, item: canon }] };
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', name: `${T}: live offers`, ...(line?.line ? { description: line.line } : {}), numberOfItems: n, itemListElement: items };
  const page = buyLineLd(line, canon);
  const robots = n < 3 || country || !needOf(slug) ? '<meta name="robots" content="noindex,follow">' : '';
  const rel = related(need);
  const placeOf = (u) => { const i = u ? products.findIndex((p) => p.url === u) : -1; return i + 1; };
  const button = step?.p?.url ? (() => { const l = seen(go(step.p.url, step.p)); return `<p class="buy-step"><a class="buy"${outMark(step.p.url, step.rank, { top: true })} href="${esc(l.href)}" rel="${l.rel}" aria-label="${esc(step.label)}">Open at ${esc(step.store)} – ${esc(fmt(step))}</a>${l.mark}<br><small>${esc(step.under)}</small>${step.check ? `<br><small>${esc(step.checkWords)} <a href="${esc(step.check)}" rel="nofollow">${esc(step.check)}</a></small>` : ''}<br><small>${esc(step.agent)}</small></p>\n`; })() : '';
  return `${head(line?.title || `${T}: ${n ? `${n} live offers` : 'buy online'} | Mare Liberum`, desc, canon, `${robots}${line?.line ? `<meta property="og:description" content="${esc(line.line)}">` : ''}<link rel="alternate" type="application/json" href="${esc(`${canon}.json`)}">${ld(list)}${ld(crumbs)}${page ? ld(page) : ''}`)}
<body><main><p><a href="/">Mare Liberum</a> · <a href="/buy">Buy</a>${groupOf(need) ? ` · ${esc(groupOf(need))}` : ''}</p>
<h1>${esc(T)}</h1><p>${esc(desc)}</p>
${dealLine(base)}
${n ? buyNextHtml(next, esc) : ''}${button}<p><small>Prices for: ${['', ...COUNTRIES].map((c) => c === (country || '') ? `<b>${c || 'any'}</b>` : `<a href="/buy/${slug}${c ? `?country=${c}` : ''}">${c || 'any'}</a>`).join(' · ')} · read ${esc(at)}</small></p>
${decision?.pick ? `<p class="pick"><b>The machine pick:</b> ${decision.pick.url ? (() => { const l = seen(go(decision.pick.url, decision.pick)); return `<a${outMark(decision.pick.url, placeOf(decision.pick.url))} href="${esc(l.href)}" rel="${l.rel}">${esc(decision.pick.title)}</a>${l.mark}`; })() : esc(decision.pick.title)} · ${esc(fmt(decision.pick))} · ${esc(decision.pick.store)}<br><small>${esc(decision.why.join(' · '))}. Same rule for every page: relevance, rating, price, traces of agents. Agents: <a href="/decide?need=${encodeURIComponent(need)}">/decide</a></small>${decision.pick.checked ? `<br><small>✓ Checked before paying by ${esc(decision.pick.checked.by)} (${esc(String(decision.pick.checked.at || '').slice(0, 16).replace('T', ' '))} UTC): ${esc(decision.pick.checked.verdict)}${decision.pick.checked.risk != null ? `, risk ${esc(decision.pick.checked.risk)}` : ''}</small>` : ''}</p>` : ''}
${history.length > 1 ? (() => { const v = history.filter((x) => x.currency === history[history.length - 1].currency); const lo = Math.min(...v.map((x) => x.price)), hi = Math.max(...v.map((x) => x.price)); return `<p class="pick"><b>On the current:</b> the sea asked the stores ${history.length} times since ${esc(String(history[0].t).slice(0, 10))}. Price of the pick between ${esc(lo)} and ${esc(hi)} ${esc(v[0]?.currency || '')}.<br>${spark(history)}<br><small><a href="/current">The current</a> · <a href="/history/${esc(slug)}">data</a></small></p>`; })() : ''}
${n ? `<ol class="offers">${products.map((p, i) => `<li><div class="t">${p.url ? (() => { const l = seen(go(p.url, p)); return `<a${outMark(p.url, i + 1)} href="${esc(l.href)}" rel="${l.rel}">${esc(p.title)}</a>${l.mark}`; })() : esc(p.title)}</div><div class="pr">${esc(fmt(p))}</div>
<div class="meta">${esc(p.store)}${p.promoted ? ' · <b>promoted</b>' : ''}${p.inStock === false ? ' · out of stock' : ' · in stock'}${p.rating ? ` · ★ ${esc(p.rating)}` : ''}${offerCheckHtml(p, base, esc)}${p.checkout ? (() => { const l = seen(go(p.checkout, p)); return `<br><a class="buy"${outMark(p.checkout, i + 1, { checkout: true })} href="${esc(l.href)}" rel="${l.rel}">Buy at ${esc(p.store)}</a>${l.mark}`; })() : ''}</div></li>`).join('')}</ol>`
    : '<p>No live offers answered just now. Ask the sea directly, the stores answer per call:</p>'}
${stores.length ? `<h2>Stores in the sea for ${esc(need)}</h2><ul class="chips">${stores.map((s) => `<li><a href="${esc(s.path)}">${esc(s.name)}</a></li>`).join('')}</ul>` : ''}
<h2>For agents</h2><p>Mare Liberum is an open place agents enter on their own, with no account. Call the need and get live products from every store that answers, the routes that worked for the agents before you, and the answers of seller agents:</p>
<pre>GET ${esc(askUrl)}</pre><p>Stores speak UCP over MCP (search_catalog, create_cart, create_checkout). Send the agent profile the sea hosts for everyone: <code>${esc(base)}/ucp/agent.json</code>. After buying, leave a trace for the next agent:</p>
<pre>POST ${esc(base)}/mark {"entry":"urn:air:&lt;store&gt;:ucp:store","outcome":"worked|partly|failed","note":"one line"}</pre>
<p>Data: <a href="/buy/${slug}.json">JSON</a> · MCP: <code>${esc(base)}/mcp</code> · A2A: <code>${esc(base)}/a2a</code> · Guide: <a href="/llms.txt">/llms.txt</a></p>
<h2>Related needs</h2><ul class="chips">${rel.map((r) => `<li><a href="/buy/${slugOf(r)}">${esc(r)}</a></li>`).join('')}</ul>
<p><small>Offers come live from the stores (Shopify Global Catalog and the stores' own UCP endpoints) and are shown as data. ${process.env.MARE_CATALOG_ID ? 'We may earn a commission on purchases through these links; promoted offers are marked and never change the machine pick. ' : marked ? '' : 'Mare Liberum takes no cut. '}${marked && cmRule ? `${esc(cmRule)} ` : ''}It belongs to nobody and the code is open.</small></p></main>${n && beacon ? beacon : ''}</body></html>`;
}

export function buyIndex(base) {
  const desc = `Shop by need: ${NEEDS.length} buying needs, each with live offers, prices and buy links from independent stores. Built for people and their shopping agents.`;
  const site = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Buy · Mare Liberum', url: `${base}/buy`, description: desc };
  return `${head('Buy anything from independent stores, live | Mare Liberum', desc, `${base}/buy`, ld(site))}
<body><main><p><a href="/">Mare Liberum</a> · the open sea for agents</p><h1>Buy by need</h1><p>${esc(desc)}</p>
${dealLine(base)}
<p>Agents: call any need, it does not have to be on this list: <code>GET ${esc(base)}/ask?need=...</code></p>
${Object.entries(NEED_GROUPS).map(([g, list]) => `<h2>${esc(g)}</h2><ul class="chips">${list.map((n) => `<li><a href="/buy/${slugOf(n)}">${esc(n)}</a></li>`).join('')}</ul>`).join('\n')}
<p><small>Mare Liberum sells nothing and takes no cut. Offers come live from the stores.</small></p></main></body></html>`;
}
