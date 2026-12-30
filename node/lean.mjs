// Mare Liberum · the lean reader: what an agent needs of a page, and nothing it does not
// An agent pays for every token it reads. A page as the web sends it is mostly what a person never reads: menus, cookie
// banners, footers, galleries, the same links again and again, the template of a shop. The lean reader keeps the main
// part of a page and leaves the rest out before it writes the page as Markdown:
//   the page is parsed once, leniently, the way browsers read broken pages
//   left out: what a person does not see (scripts, styles, hidden boxes, text only for screen readers), form controls,
//     and boxes whose tag, role, class or id name navigation, headers, footers, sidebars, cookies, consent, sharing,
//     newsletters, pop-ups, drawers or other products — never a box that holds the page's main part or its heading
//   the main part is the page's main element (or role=main), else its largest article, else what is left of the body
//   a product page (Shopify, and any page with schema.org Product data) starts with what an agent buys by: the name, the
//     price and its currency, whether it is in stock, the options, the rating and the address of the page; the page's
//     own text follows, without the shop's template (pickers, galleries, other products, review widgets, price chatter)
//   links are written once each, without tracking parameters, as a path when they stay on the page's own site; links to
//     the same page, images and empty list items are left out; a line said twice is said once
// What the page says stays: its heading, prices, facts, tables, code, and the links that lead on.

// ---------------------------------------------------------------- characters
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', laquo: '«', raquo: '»', copy: '©', reg: '®', euro: '€', pound: '£', yen: '¥', cent: '¢', trade: '™', deg: '°', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', bull: '•', times: '×', frac12: '½', frac14: '¼', frac34: '¾', shy: '' };
// (since 3.250) the signs of measures and formulas and the letters of European names: "&micro;g" and "K&ouml;ln" had stayed as they stand in the source
for (const [names, chars] of [['micro sup1 sup2 sup3 plusmn minus le ge ne asymp equiv infin permil prime Prime ordm ordf sect para not divide radic sum prod int part nabla isin notin cap cup sub sup sube supe rarr larr uarr darr harr rArr lArr hArr check cross star phone female male sbquo bdquo lsaquo rsaquo dagger Dagger iexcl iquest brvbar curren uml acute cedil macr thinsp ensp emsp numsp zwnj zwj ohm', 'µ ¹ ² ³ ± − ≤ ≥ ≠ ≈ ≡ ∞ ‰ ′ ″ º ª § ¶ ¬ ÷ √ ∑ ∏ ∫ ∂ ∇ ∈ ∉ ∩ ∪ ⊂ ⊃ ⊆ ⊇ → ← ↑ ↓ ↔ ⇒ ⇐ ⇔ ✓ ✗ ☆ ☎ ♀ ♂ ‚ „ ‹ › † ‡ ¡ ¿ ¦ ¤ ¨ ´ ¸ ¯ _ _ _ _ _ _ Ω'],
  ['Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml oslash ugrave uacute ucirc uuml yacute thorn yuml OElig oelig Scaron scaron Zcaron zcaron Lstrok lstrok', 'À Á Â Ã Ä Å Æ Ç È É Ê Ë Ì Í Î Ï Ð Ñ Ò Ó Ô Õ Ö Ø Ù Ú Û Ü Ý Þ ß à á â ã ä å æ ç è é ê ë ì í î ï ð ñ ò ó ô õ ö ø ù ú û ü ý þ ÿ Œ œ Š š Ž ž Ł ł'],
  ['Alpha Beta Gamma Delta Theta Lambda Pi Sigma Phi Psi Omega alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi chi psi omega', 'Α Β Γ Δ Θ Λ Π Σ Φ Ψ Ω α β γ δ ε ζ η θ ι κ λ μ ν ξ π ρ σ τ υ φ χ ψ ω']]) { const c = chars.split(' '); names.split(' ').forEach((n, i) => { ENT[n] ??= c[i] === '_' ? (/zw/.test(n) ? '' : ' ') : c[i]; }); }
const cp = (n) => { try { return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } catch { return ''; } };
export const entities = (s) => String(s || '').replace(/&#x([0-9a-f]+);/gi, (_, h) => cp(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => cp(Number(d))).replace(/&([a-z]+[0-9]*);/gi, (m, n) => ENT[n] ?? ENT[n.toLowerCase()] ?? m);
const one = (s) => String(s ?? '').replace(/[\s ]+/g, ' ').trim();

// ---------------------------------------------------------------- a lenient parser: which text stands in which box
const VOID = new Set('area base br col embed hr img input link meta param source track wbr keygen command'.split(' '));
// elements whose content is not markup: read to their end tag at once (title is kept, the rest is never written)
const RAW = new Set('script style textarea title xmp noscript template iframe noembed noframes svg math'.split(' '));
const CLOSES_P = new Set('address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr main menu nav ol p pre section table ul'.split(' '));
const IMPLIED = { li: new Set(['li']), dt: new Set(['dt', 'dd']), dd: new Set(['dt', 'dd']), tr: new Set(['tr', 'td', 'th']), td: new Set(['td', 'th']), th: new Set(['td', 'th']), option: new Set(['option']), thead: new Set(['tbody', 'tfoot', 'tr', 'td', 'th']), tbody: new Set(['thead', 'tbody', 'tfoot', 'tr', 'td', 'th']), tfoot: new Set(['thead', 'tbody', 'tr', 'td', 'th']) };
const DEPTH = 500;
// max: how many characters of markup are read at most (the insides of scripts, styles and pictures are not counted: they
// are skipped, not read); what stands after that is left out and the root says so (cut)
export function parseHtml(html, { max = Infinity } = {}) {
  const root = { tag: '#root', a: '', kids: [], up: null }; let cur = root, depth = 0, skipped = 0;
  const re = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\?[^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;
  const s = String(html || ''); let m;
  while ((m = re.exec(s))) {
    if (re.lastIndex - skipped > max) {
      // the limit falls inside this piece: text is kept up to it, a tag is left out
      if (m[0][0] !== '<') { const room = max - (m.index - skipped); if (room > 0) cur.kids.push(m[0].slice(0, room)); }
      root.cut = true; break;
    }
    const [all, close, open, attrs] = m;
    if (open) {
      const tag = open.toLowerCase();
      if (tag === 'p' || CLOSES_P.has(tag)) { if (cur.tag === 'p') { cur = cur.up; depth--; } }
      const imp = IMPLIED[tag]; if (imp) while (cur !== root && imp.has(cur.tag)) { cur = cur.up; depth--; }
      const el = { tag, a: attrs || '', kids: [], up: cur }; cur.kids.push(el);
      if (RAW.has(tag)) {
        const end = new RegExp(`</${tag}\\s*>`, 'ig'); end.lastIndex = re.lastIndex; const e = end.exec(s);
        if (tag === 'title') el.kids.push(s.slice(re.lastIndex, e ? e.index : s.length));
        // a formula by its own source, a sign by its name: their markup is never written, what they say is
        if ((tag === 'math' || tag === 'svg') && e && e.index - re.lastIndex < 40_000) el.inner = s.slice(re.lastIndex, e.index);
        skipped += (e ? e.index : s.length) - re.lastIndex; re.lastIndex = e ? end.lastIndex : s.length; continue;
      }
      if (!VOID.has(tag) && !/\/\s*$/.test(attrs || '') && depth < DEPTH) { cur = el; depth++; }
    } else if (close) {
      const tag = close.toLowerCase(); let n = cur, d = depth; while (n !== root && n.tag !== tag) { n = n.up; d--; }
      if (n !== root) { cur = n.up; depth = d - 1; }
    } else if (all[0] !== '<' || all.length === 1) cur.kids.push(all);
  }
  return root;
}
// the attributes of an element, read once when they are first asked for
const ATTR = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
export function attrs(el) {
  if (el.o) return el.o;
  const o = {}; ATTR.lastIndex = 0; let m;
  while ((m = ATTR.exec(el.a || ''))) { const k = m[1].toLowerCase(); if (!(k in o)) o[k] = m[2] ?? m[3] ?? m[4] ?? ''; }
  return (el.o = o);
}
const isEl = (k) => typeof k !== 'string';
const safeDecode = (x) => { try { return decodeURIComponent(x); } catch { return x; } };
// every box under a box, the box first, in the page's order (a list, not a generator: a deep page is walked once, quickly)
function elements(root) { const out = [], stack = [root]; while (stack.length) { const n = stack.pop(); out.push(n); for (let i = n.kids.length - 1; i >= 0; i--) { const k = n.kids[i]; if (typeof k !== 'string') stack.push(k); } } return out; }
// the characters of text in each box, once, from the leaves up; and how much of it, in how many links, is link text
function measure(root) {
  const order = elements(root);
  for (let i = order.length - 1; i >= 0; i--) {
    const n = order[i]; let len = 0, ll = 0, lc = 0;
    for (const k of n.kids) { if (isEl(k)) { len += k.len || 0; ll += k.ll || 0; lc += k.lc || 0; } else len += k.replace(/\s+/g, '').length; }
    if (n.tag === 'a') { ll = len; lc += 1; }
    n.len = len; n.ll = ll; n.lc = lc;
  }
  return order;
}
// a box that is mostly links (a table of contents, a list of related pages): three links or more, half its text or more
const linky = (n) => (n.lc || 0) >= 3 && (n.ll || 0) >= (n.len || 0) * 0.5;
const textOfEl = (el) => { let out = ''; for (const k of el.kids) out += isEl(k) ? (k.tag === 'br' ? ' ' : textOfEl(k)) : k; return out; };

// ---------------------------------------------------------------- what a person does not see, and what is not the page
const DROP_TAGS = new Set('script style noscript template svg iframe canvas object embed head title button select input textarea option optgroup datalist dialog map audio video picture source track label fieldset legend meter progress output'.split(' '));
// roles that are never the page's text; and the roles of the site's frame, left out around the main part only
const ROLE_ALWAYS = /^(navigation|search|menu|menubar|dialog|alertdialog|tooltip|toolbar)$/i;
const ROLE_FRAME = /^(banner|contentinfo|complementary)$/i;
// A class or id says what a box is by a whole name, or by the parts a name is made of (split at - and _): "cookie-banner",
// "site-cookie-banner__inner". A word inside another name says nothing: a "cookie-recipe" is a recipe, a "share-price" a
// stock quote, "social-security" a benefit, a "localization-guide" a guide.
//   UI words: a box whose name starts or ends with one of them is never the page's text, inside the main part or around it
const UI_WORDS_BOX = new Set('gdpr popup popups modal modals drawer drawers toast wishlist breadcrumb breadcrumbs nav navbar navigation megamenu skiplink backtotop'.split(' '));
//   tooltip words: a box named so goes only when it holds no full sentence ("Add to cart" goes; a glossary note that explains
//   a term in a sentence is the page's text and stays); role=tooltip always goes (ROLE_ALWAYS)
const TIP_WORDS = new Set('tooltip tooltips'.split(' '));
// a full sentence: four words or more that end in . ! or ?
const fullSentence = (s) => /(?:^|[.!?:]\s+)(?:[^\s.!?]+\s+){3,}[^\s.!?]+[.!?](?:\s|$)/u.test(one(s));
//   frame words: the site's head, menus, footer and sidebars, left out around the main part; inside it a "header" is the
//   title of a section, a "menu" what a restaurant serves, and a footer or sidebar stays unless it is mostly links
const FRAME_WORDS = new Set('header masthead topbar banner menu menus footer sidebar announcement announcements'.split(' '));
//   a topic and a kind of widget, side by side in a name: "cookie" + "banner", "share" + "buttons", "currency" + "selector"
const W = (s) => new Set(s.split(' '));
const CONSENT = W('banner bar notice notification popup modal dialog overlay consent settings preferences prompt wall law box panel');
const SHARING = W('buttons button btn btns icons icon links link bar widget tools toolbar menu popup share sharing');
const SIGNUP = W('form signup popup modal banner bar widget box block');
const SLIDES = W('counter buttons button controls control dots dot pagination pager arrows arrow bullets nav navigation prev next');
const PICKER = W('selector select switcher picker form dropdown toggle popup modal drawer menu');
const PAIRS = { cookie: CONSENT, cookies: CONSENT, consent: CONSENT, privacy: W('banner bar notice popup modal'), share: SHARING, sharing: SHARING, social: SHARING, newsletter: SIGNUP, subscribe: SIGNUP, subscription: SIGNUP, localization: PICKER, locale: PICKER, language: PICKER, lang: PICKER, country: PICKER, currency: PICKER, region: PICKER,
  cart: W('drawer popup notification modal overlay flyout sidebar preview'), search: W('form modal overlay drawer popup bar toggle box'), chat: W('widget button launcher bubble popup frame'), payment: W('icons icon logos badges'), app: W('banner'), promo: W('bar banner popup strip'), age: W('gate verification popup modal'), notify: W('modal popup'),
  slider: SLIDES, slideshow: SLIDES, carousel: SLIDES, swiper: SLIDES, splide: SLIDES, flickity: SLIDES };
const CONCAT = new Set(Object.entries(PAIRS).flatMap(([t, ws]) => [...ws].map((w) => t + w)));
//   names of widgets in more than two parts (whole, or at the start or the end of a name), and the makers of consent and
//   chat widgets (at the start of a name)
const COMPOUNDS = ['visually hidden', 'sr only', 'screen reader text', 'screenreader text', 'skip link', 'skip to content', 'back to top', 'scroll to top', 'mega menu', 'mobile menu', 'menu drawer', 'predictive search', 'recently viewed', 'product recommendations', 'you may also like', 'related products', 'cross sell', 'up sell', 'upsell', 'crosssell', 'quick view', 'quickview', 'quick shop', 'quickshop', 'quick add modal', 'sticky atc', 'sticky add to cart', 'sticky cart', 'sticky buy', 'atc sticky', 'cart sticky', 'mini cart', 'minicart', 'side cart', 'cart notification', 'announcement bar', 'age gate'].map((x) => x.split(' '));
const MAKERS = /^(onetrust|cookiebot|cybotcookiebot|usercentrics|didomi|iubenda|cookieyes|cky-|osano|termly|klaro|truste|trustarc|cmplz|borlabs|qc-cmp|intercom|zendesk|tidio|gorgias|klaviyo|privy|attentive)/;
//   on a product page, the shop's widgets around the product: reviews and ratings (the rating is in the essentials), as a
//   whole part anywhere in a name ("product-reviews-section"); a page that is no product keeps them
const SHOP_WORDS = new Set('review reviews rating ratings testimonial testimonials judgeme jdgm yotpo okendo stamped loox junip trustpilot spr instafeed fbt'.split(' '));
const SHOP_COMPOUNDS = ['ali reviews', 'product recommendations', 'complementary products', 'frequently bought', 'frequently bought together', 'instagram feed'].map((x) => x.split(' '));
// (each class name is judged once, its verdict kept: a page repeats the same names thousands of times)
const CONCAT_START = new RegExp(`^(${[...CONCAT].join('|')})`), CONCAT_END = new RegExp(`(${[...CONCAT].join('|')})$`);
const seqSet = (list) => new Set(list.map((c) => c.join(' '))), COMPOUND_SET = seqSet(COMPOUNDS), SHOP_SET = seqSet(SHOP_COMPOUNDS);
const MAXSEQ = Math.max(...[...COMPOUNDS, ...SHOP_COMPOUNDS].map((c) => c.length));
const edgeSeq = (w, set) => { for (let n = 1; n <= Math.min(MAXSEQ, w.length); n++) if (set.has(w.slice(0, n).join(' ')) || set.has(w.slice(w.length - n).join(' '))) return true; return false; };
//   a whole name (or a whole part of a BEM name, "newsletter__wrapper") that is a widget by itself
const WHOLE_UI = new Set('newsletter newsletters newsletter-signup email-signup email-signup-banner signup-form'.split(' '));
const verdicts = new Map();
// a name in BEM parts ("shopify-block-x7__related-products-slider", "newsletter__wrapper") is judged as a whole and part
// by part (a widget part makes it a widget; the strongest verdict counts: ui, then frame, then shop)
function nameKind(raw) {
  const t = raw.toLowerCase(); let v = verdicts.get(t);
  if (v !== undefined) return v;
  v = judgeName(t);
  if (v !== 'ui' && t.includes('__')) for (const part of t.split('__')) { const x = judgeName(part); if (x === 'ui') { v = 'ui'; break; } if (x === 'tip' || (x === 'frame' && v !== 'tip') || (x === 'shop' && !v)) v = x; }
  if (verdicts.size > 50_000) verdicts.clear();
  verdicts.set(t, v);
  return v;
}
function judgeName(t) {
  let v = null;
  if (WHOLE_UI.has(t)) return 'ui';
  const w = t.split(/[_-]+/).filter(Boolean);
  if (w.length) {
    const ends = w.length === 1 ? [w[0]] : [w[0], w[w.length - 1]], joined = w.join('');
    if (MAKERS.test(t) || ends.some((x) => UI_WORDS_BOX.has(x)) || w.some((x, i) => i + 1 < w.length && PAIRS[x]?.has(w[i + 1]))
      || CONCAT.has(joined) || CONCAT_START.test(w[0]) || CONCAT_END.test(w[w.length - 1]) || edgeSeq(w, COMPOUND_SET) || COMPOUND_SET.has(joined)) v = 'ui';
    else if (ends.some((x) => TIP_WORDS.has(x))) v = 'tip';
    else if (ends.some((x) => FRAME_WORDS.has(x))) v = 'frame';
    else if (w.some((x) => SHOP_WORDS.has(x)) || edgeSeq(w, SHOP_SET)) v = 'shop';
  }
  return v;
}
// the verdict on one box's names (class, id, and a custom element's own name): 'ui', 'tip', 'frame', 'shop' or null
function boxKind(names) {
  let kind = null;
  for (const raw of names) { const v = nameKind(raw); if (v === 'ui') return 'ui'; if (v === 'tip') kind = 'tip'; else if (v === 'frame' && kind !== 'tip') kind = 'frame'; else if (v === 'shop' && !kind) kind = 'shop'; }
  return kind;
}
const RESPONSIVE_SHOW = /^(sm|md|lg|xl|2xl):(block|flex|inline|inline-block|inline-flex|grid|table|contents)$/;
function hiddenEl(el) {
  const o = attrs(el);
  if ('hidden' in o || o['aria-hidden'] === 'true') return true;
  if (o.style && /display\s*:\s*none|visibility\s*:\s*hidden/i.test(o.style)) return true;
  if (o.class) { const c = o.class.split(/\s+/); if (c.includes('hidden') && !c.some((x) => RESPONSIVE_SHOW.test(x))) return true; }
  return false;
}
// the names a box gives itself: its classes, its id, and the name of a custom element (cart-drawer, quick-add-modal)
function boxNames(el) {
  const o = attrs(el), out = `${o.class || ''} ${o.id || ''}`.split(/\s+/).filter(Boolean);
  if (el.tag.includes('-')) out.push(el.tag);
  return out;
}

// the page's own heading: the first h1 a person sees, inside its main part when it has one
function headingOf(root) {
  const seen = [];
  for (const el of elements(root)) if (el.tag === 'h1' && one(entities(textOfEl(el)))) seen.push(el);
  const visible = seen.filter((h) => { for (let n = h; n && n.tag !== '#root'; n = n.up) { if (hiddenEl(n)) return false; if (boxNames(n).some((c) => /^(visually-hidden|sr-only|screen-reader-text)$/i.test(c))) return false; } return true; });
  const inMain = visible.find((h) => { for (let n = h.up; n; n = n.up) { if (n.tag === 'main' || n.tag === 'article' || /^main$/i.test(attrs(n).role || '')) return true; } return false; });
  return inMain || visible[0] || null;
}

// ---------------------------------------------------------------- the page as data: schema.org Product, a Shopify product
const looseJson = (s) => {
  const t = String(s || '').replace(/^\s*<!--|-->\s*$/g, '').replace(/^\s*\/\/<!\[CDATA\[|\/\/\]\]>\s*$/g, '').trim();
  if (!t) return null;
  try { return JSON.parse(t); } catch {}
  try { return JSON.parse(t.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')); } catch { return null; }
};
const typeIs = (x, ...names) => [].concat(x?.['@type'] || []).some((t) => names.includes(String(t).replace(/^(https?:\/\/)?schema\.org\//, '').replace(/^schema:/, '')));
function productNodes(html) {
  const out = [];
  for (const m of String(html).matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    const j = looseJson(m[1]); if (!j) continue;
    // (the products of a list, ItemList, are a listing, not the page's product: they are not walked into)
    const walk = (x, d) => { if (d > 6 || !x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach((y) => walk(y, d + 1)); if (typeIs(x, 'Product', 'ProductGroup', 'IndividualProduct', 'ProductModel')) out.push(x); for (const k of ['@graph', 'mainEntity']) if (x[k]) walk(x[k], d + 1); };
    walk(j, 0);
  }
  return out;
}
// a Shopify product as the theme writes it into the page ({{ product | json }}), for the product the address names. A
// page often holds several objects with that handle (apps keep their own copies): the fullest one is taken — options
// named, prices above zero, availability, the description
function shopifyProduct(html, handle) {
  if (!handle) return null;
  const s = String(html), want = `"handle":"${handle}"`; let at = 0, tries = 0, best = null, top = 0;
  while (tries < 12 && (at = s.indexOf(want, at)) !== -1) {
    tries++;
    const start = s.lastIndexOf('{"id":', at); at += want.length;
    if (start === -1 || at - start > 4000) continue;
    const end = closing(s, start); if (end === -1) continue;
    const j = looseJson(s.slice(start, end + 1));
    if (!j || j.handle !== handle || !Array.isArray(j.variants) || !j.variants.length) continue;
    const v = j.variants;
    const sc = (v.some((x) => x && 'option1' in x) ? 3 : 0) + (Array.isArray(j.options) && j.options.length ? 2 : 0) + (v.some((x) => cents(x?.price) > 0) ? 2 : 0) + (v.some((x) => typeof x?.available === 'boolean') ? 1 : 0) + (typeof j.description === 'string' ? 1 : 0);
    if (sc > top) { top = sc; best = j; }
  }
  return best && top >= 2 ? best : null;
}
// where the JSON object that starts at i ends (strings and escapes respected), or -1
function closing(s, i) {
  let d = 0, str = false;
  for (let k = i, n = Math.min(s.length, i + 600_000); k < n; k++) {
    const c = s[k];
    if (str) { if (c === '\\') k++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === '{' || c === '[') d++; else if (c === '}' || c === ']') { d--; if (d === 0) return k; }
  }
  return -1;
}
const AVAIL = { instock: 'in stock', instoreonly: 'in store only', onlineonly: 'in stock', limitedavailability: 'limited', preorder: 'pre-order', presale: 'pre-sale', backorder: 'back-order', outofstock: 'out of stock', soldout: 'sold out', discontinued: 'discontinued' };
const availOf = (v) => { const k = String(v || '').replace(/^.*\//, '').toLowerCase(); return AVAIL[k] || null; };
const inStock = (a) => a === 'in stock' || a === 'limited' || a === 'in store only';
const num = (v) => { if (v == null || v === '') return null; const n = Number(String(v).replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const money = (n) => (n == null ? null : (Math.round(n * 100) / 100).toFixed(2));
// Shopify writes prices in cents when it writes numbers ({{ product | json }}), in units when it writes them as text with a point
const cents = (v) => (v == null || v === '' ? null : typeof v === 'number' ? v / 100 : String(v).includes('.') ? num(v) : num(v) / 100);
const strOf = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.name || v['@id'] || '' : v == null ? '' : String(v));
function offersOf(x) {
  const o = x?.offers; if (!o) return [];
  const list = [];
  for (const it of [].concat(o)) {
    if (!it || typeof it !== 'object') continue;
    if (Array.isArray(it.offers)) list.push(...it.offers.filter((y) => y && typeof y === 'object'));
    list.push(it);
  }
  return list.map((f) => {
    const specs = [].concat(f.priceSpecification || []), was = specs.find((p) => /strikethrough|listprice|msrp/i.test(String(p?.priceType || '')));
    return { price: num(f.price ?? specs.find((p) => !/strikethrough|listprice|msrp/i.test(String(p?.priceType || '')))?.price), low: num(f.lowPrice), high: num(f.highPrice), cur: strOf(f.priceCurrency || specs[0]?.priceCurrency) || null, avail: availOf(f.availability), url: strOf(f.url), name: one(f.name), sku: strOf(f.sku), was: num(was?.price), count: num(f.offerCount) };
  });
}
const variantIdOf = (u) => /[?&]variant=(\d+)/.exec(String(u || ''))?.[1] || null;
// a short value of the structured data, taken as a fact: one line, no address and no markup in it, at most n characters
// (free text of the structured data, a description or a review, is never taken: a person does not see it)
const fact = (s, n) => { const t = one(entities(strOf(s))).replace(/[\u0000-\u001f\u007f]/g, ''); if (!t || /https?:\/\/|www\.|[<>]/i.test(t)) return null; return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
// the essentials of a product page, or null when the page is no product
export function productOf(html, pageUrl, { heading } = {}) {
  let page; try { page = new URL(pageUrl); } catch { page = null; }
  const h = String(html || ''), head = h.slice(0, 400_000);
  const meta = (k) => { for (const m of head.matchAll(/<meta\b[^>]*>/gi)) { const t = m[0], n = /(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(t)?.[1]?.toLowerCase(); if (n === k) return entities(/content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i.exec(t)?.slice(1).find((x) => x != null) || '').trim() || null; } return null; };
  const handle = /\/products\/([^/?#]+)/.exec(page?.pathname || '')?.[1] || null;
  const nodes = productNodes(h), sp = shopifyProduct(h, handle ? safeDecode(handle) : null);
  const ogType = (meta('og:type') || '').toLowerCase(), ogPrice = num(meta('og:price:amount') || meta('product:price:amount'));
  if (!nodes.length && !sp && !(ogType.includes('product') && ogPrice != null)) return null;
  // the product this page is about: the one whose address is this page, else the one with offers or variants
  const pathOf = (u) => { try { return new URL(u, pageUrl).pathname.replace(/\/+$/, ''); } catch { return ''; } };
  const here = page?.pathname.replace(/\/+$/, '') || '';
  const score = (x) => (pathOf(x.url || x['@id']) === here ? 4 : 0) + (x.offers ? 2 : 0) + (x.hasVariant ? 2 : 0) + (typeIs(x, 'ProductGroup') ? 1 : 0) + (x.name ? 1 : 0);
  const main = nodes.slice().sort((a, b) => score(b) - score(a))[0] || null;
  // several different products and none of them this page's own: a listing, not a product page
  if (!sp && new Set(nodes.map((x) => one(strOf(x.name)).toLowerCase()).filter(Boolean)).size > 2 && !nodes.some((x) => pathOf(x.url || x['@id']) === here)) return null;
  const same = nodes.filter((x) => x !== main && (!main?.name || !x.name || one(x.name).toLowerCase() === one(main.name).toLowerCase()));
  const pick = (f) => { for (const x of [main, ...same]) { const v = x && f(x); if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) return v; } return null; };
  const name = fact(strOf(pick((x) => x.name)) || sp?.title || heading || meta('og:title') || '', 150);
  const cur0 = pick((x) => offersOf(x).find((f) => f.cur)?.cur) || pick((x) => [].concat(x.hasVariant || []).map((v) => offersOf(v).find((f) => f.cur)?.cur).find(Boolean))
    || /Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/.exec(h)?.[1] || meta('og:price:currency') || meta('product:price:currency') || null;
  // the variants: Shopify's own list first (it knows the options), else the variants and offers of the structured data
  let variants = [], options = null;
  if (sp?.variants?.length) {
    const names = Array.isArray(sp.options) ? sp.options.map((o) => (typeof o === 'string' ? o : o?.name)).filter(Boolean) : [];
    if (names.length && !(names.length === 1 && /^title$/i.test(names[0]))) options = names.map((x) => fact(x, 30) || 'Option');
    variants = sp.variants.map((v) => ({ id: String(v.id), title: fact(v.title || v.public_title || '', 60) || '', price: cents(v.price), was: cents(v.compare_at_price) || null, avail: v.available === true ? 'in stock' : v.available === false ? 'out of stock' : null, opts: [v.option1, v.option2, v.option3].filter((o) => o != null).map((o) => fact(o, 40)).filter(Boolean), sku: v.sku || null, gtin: v.barcode || null }));
  }
  const ldVariants = [];
  for (const v of [].concat(pick((x) => x.hasVariant) || [])) { if (!v || typeof v !== 'object') continue; const f = offersOf(v)[0] || {}; ldVariants.push({ id: variantIdOf(v['@id'] || v.url || f.url), title: fact(one(strOf(v.name)).replace(name ? new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[-–—:]\\s*`, 'i') : /^$/, ''), 60) || '', price: f.price, was: f.was, cur: f.cur, avail: f.avail, props: Object.fromEntries(['color', 'size', 'material', 'pattern'].filter((k) => fact(v[k], 40)).map((k) => [k, fact(v[k], 40)])), gtin: strOf(v.gtin13 || v.gtin12 || v.gtin || v.gtin14 || v.gtin8) || null }); }
  const offers = pick((x) => offersOf(x)) || [];
  if (!variants.length && ldVariants.length) variants = ldVariants.map((v) => ({ ...v, opts: Object.values(v.props).length ? Object.values(v.props) : null }));
  if (!variants.length && offers.length > 1) variants = offers.filter((f) => f.price != null || f.avail).map((f) => ({ id: variantIdOf(f.url), title: fact(f.name, 60) || '', price: f.price, was: f.was, avail: f.avail, sku: f.sku }));
  // availability the structured data states wins over Shopify's (which a theme may not fill)
  for (const v of variants) { const ld = (v.id && ldVariants.find((x) => x.id === v.id)) || (v.id && offers.find((f) => variantIdOf(f.url) === v.id)); if (ld?.avail) v.avail = ld.avail; if (!v.gtin && ld?.gtin) v.gtin = ld.gtin; }
  if (!options && ldVariants.some((v) => Object.keys(v.props).length)) options = Object.keys(ldVariants.find((v) => Object.keys(v.props).length).props).map((k) => k[0].toUpperCase() + k.slice(1));
  // the variant the address names, else the only one
  const vid = variantIdOf(pageUrl), sel = (vid && variants.find((v) => v.id === vid)) || (variants.length === 1 ? variants[0] : null);
  const first = offers[0] || {};
  let price = sel?.price ?? null, was = sel?.was ?? null;
  const prices = variants.map((v) => v.price).filter((x) => x != null);
  const low = prices.length ? Math.min(...prices) : first.low ?? null, high = prices.length ? Math.max(...prices) : first.high ?? null;
  if (!price) price = first.price || (low != null && low === high ? low : null) || (low == null ? ogPrice : null) || price;
  if (was == null && !sel) was = first.was ?? null;
  if (was != null && price != null && was <= price) was = null;
  const known = variants.filter((v) => v.avail), stocked = known.filter((v) => inStock(v.avail));
  const avail = sel?.avail || (known.length ? (stocked.length ? 'in stock' : known[0].avail) : first.avail || availOf(meta('og:availability') || meta('product:availability')));
  const rating = pick((x) => x.aggregateRating && typeof x.aggregateRating === 'object' ? x.aggregateRating : null);
  // (Shopify's own placeholder for a shop without a vendor name is no brand)
  const brand = (fact(strOf(pick((x) => x.brand)) || sp?.vendor || '', 60) || '').replace(/^my store$/i, '') || null;
  const canon = (() => { const m = /<link\b[^>]*rel\s*=\s*["']canonical["'][^>]*>/i.exec(head)?.[0]; const href = m && /href\s*=\s*["']([^"']+)["']/i.exec(m)?.[1]; try { return new URL(entities(href || strOf(main?.url) || meta('og:url') || pageUrl), pageUrl).href; } catch { return pageUrl; } })();
  // the start of the product's description, only to find the box on the page that shows it (never written out)
  const probe = one(entities(strOf(pick((x) => x.description)) || '')).slice(0, 200) || null;
  const gtinOf = (x) => (/^\d{8,14}$/.test(String(x || '')) ? String(x) : null);
  return {
    name: name || null, brand, price, was, low: low !== high ? low : null, high: low !== high ? high : null, currency: /^[A-Za-z]{3}$/.test(String(cur0 || '').trim()) ? String(cur0).trim().toUpperCase() : null, availability: avail || null,
    variants: variants.length > 1 ? { n: variants.length, inStock: known.length ? stocked.length : null, options, list: variants, selected: sel && variants.length > 1 ? sel.title : null } : null,
    // a rating only where it can be one: 0 to the best rating (5 where the data names none); "97 of 5" is no rating
    rating: (() => { const v = rating ? num(rating.ratingValue) : null, b = (rating && num(rating.bestRating)) || 5; return v != null && v >= 0 && v <= b ? { value: v, best: b, count: num(rating.reviewCount ?? rating.ratingCount) } : null; })(),
    gtin: gtinOf(sel?.gtin) || (variants.length <= 1 ? gtinOf(strOf(main?.gtin13 || main?.gtin12 || main?.gtin || main?.gtin14 || main?.gtin8)) : null),
    // the page's canonical address: a path on this site (www. or not), else said to be another site's
    url: canon, path: (() => { try { const c = new URL(canon), site = (u) => u.hostname.replace(/^www\./, ''); return page && /^https?:$/.test(c.protocol) && site(c) === site(page) ? c.pathname + c.search : null; } catch { return null; } })(), probe, handle: handle ? safeDecode(handle) : null,
  };
}
// the options of the variants, value by value (at most a dozen values each)
function optionLines(v) {
  const n = Math.max(0, ...v.list.map((x) => x.opts?.length || 0));
  if (!n) return [`Variants: ${v.list.slice(0, 12).map((x) => x.title).filter(Boolean).join(', ')}${v.n > 12 ? `, … (${v.n})` : ''}`];
  const out = [];
  for (let i = 0; i < n; i++) {
    const vals = []; for (const x of v.list) { const o = x.opts?.[i]; if (o != null && o !== '' && !vals.includes(o)) vals.push(o); }
    if (!vals.length || (vals.length === 1 && /^default title$/i.test(vals[0]))) continue;
    const label = v.options?.[i] || (n > 1 ? `Option ${i + 1}` : 'Variants');
    out.push(`${label}: ${vals.slice(0, 12).join(', ')}${vals.length > 12 ? `, … (${vals.length})` : ''}`);
  }
  return out;
}
// the essentials: the page's own heading (what a person sees), then what the page's structured data states, said to be
// that; a value of the structured data a person may never see is never written as the page's text
export const STRUCTURED = 'Structured data on this page:';
export function essentialsMd(p, { heading } = {}) {
  if (!p) return '';
  const cur = p.currency ? ` ${p.currency}` : '', m = (x) => `${money(x)}${cur}`;
  const lines = [];
  if (!heading && p.name) lines.push(`Name: ${p.name}`);
  if (p.price != null) lines.push(`Price: ${m(p.price)}${p.was != null ? ` (was ${m(p.was)})` : ''}${p.low != null && p.high != null && p.low !== p.high ? ` · all variants ${money(p.low)}–${m(p.high)}` : ''}`);
  else if (p.low != null) lines.push(`Price: ${money(p.low)}–${m(p.high)}`);
  const v = p.variants;
  if (p.availability) lines.push(`Availability: ${p.availability}${v?.inStock != null ? (v.selected && !inStock(p.availability) ? `; ${v.inStock} of ${v.n} variants in stock` : ` (${v.inStock} of ${v.n} variants)`) : ''}`);
  if (v?.selected) lines.push(`Selected: ${v.selected}`);
  if (v) for (const l of optionLines(v)) lines.push(l);
  if (p.brand) lines.push(`Brand: ${p.brand}`);
  if (p.rating?.value != null) lines.push(`Rating: ${Math.round(p.rating.value * 100) / 100} of ${p.rating.best}${p.rating.count != null ? ` (${p.rating.count} review${p.rating.count === 1 ? '' : 's'})` : ''}`);
  if (p.gtin) lines.push(`GTIN: ${p.gtin}`);
  if (p.path) lines.push(`Page: ${p.path}`); else if (p.url) lines.push(`Canonical (other site): ${p.url}`);
  return `${heading ? `# ${heading}\n\n` : ''}${lines.length ? `${STRUCTURED}\n${lines.map((l) => `- ${l}`).join('\n')}` : ''}`.trim();
}
// the amounts of money a line names (a number with two decimals is read with either mark), rounded to the cent
const MONEY = /[$€£¥₹]|\b(usd|eur|gbp|aud|cad|chf|nzd|jpy|sek|nok|dkk|pln|inr)\b|\d[.,]\d{2}(?!\d)/i;
function amountsOf(l) {
  const out = [];
  for (const m of String(l).matchAll(/\d[\d.,\u00a0 ]*\d|\d/g)) {
    const s = m[0].replace(/[\s\u00a0]/g, ''), last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    const v = last >= 0 && s.length - last - 1 === 2 ? Number(`${s.slice(0, last).replace(/[.,]/g, '')}.${s.slice(last + 1)}`) : Number(s.replace(/[.,]/g, ''));
    if (Number.isFinite(v)) out.push(Math.round(v * 100) / 100);
  }
  return out;
}
// every amount the essentials state (price, the price before, the range, each variant, the saving)
function amountsKnown(p) {
  const s = new Set(), add = (x) => { if (x != null && Number.isFinite(x)) s.add(Math.round(x * 100) / 100); };
  add(p.price); add(p.was); add(p.low); add(p.high); for (const v of p.variants?.list || []) { add(v.price); add(v.was); }
  if (p.price != null && p.was != null) add(p.was - p.price);
  return s;
}
// what a line of the page says about stock: in, out, pre (for "Sale Sold out", the badges of a shop's template, too)
const STOCK = { in: /^(in stock|available|in stock now|ready to ship|ships today|lieferbar|auf lager|vorrätig|disponible|en stock)$/, out: /^(out of stock|sold out|unavailable|currently unavailable|not available|no longer available|ausverkauft|nicht verfügbar|nicht lieferbar|épuisé|agotado)$/, pre: /^(pre-?order|coming soon|back-?order|available soon)$/ };
const stockOf = (k) => { const s = k.replace(/^(availability|available|stock|status)\s*:\s*/, '').replace(/^sale\s+|\s+sale$/g, '').replace(/[!.]+$/, '').trim(); for (const [c, re] of Object.entries(STOCK)) if (re.test(s)) return c; return null; };
const stockClass = (a) => (!a ? null : inStock(a) ? 'in' : /out of stock|sold out|discontinued/.test(a) ? 'out' : /pre-order|pre-sale|back-order/.test(a) ? 'pre' : null);

// ---------------------------------------------------------------- links: once each, short, without tracking
const TRACK = /^(utm_[a-z_]+|_gsid|_pos|_sid|_ss|_psq|_v|_ga|_gl|gclid|gclsrc|dclid|fbclid|msclkid|yclid|igshid|mc_cid|mc_eid|_hsenc|_hsmi|mkt_tok|srsltid|pk_[a-z_]+|mtm_[a-z_]+|oly_[a-z_]+|vero_[a-z_]+|ref_src|ref_url|spm|scm|trk|trkid|cmpid|campaign_id|ad_id|adgroupid|affiliate_id)$/i;
export function cleanUrl(u) {
  let x; try { x = new URL(u); } catch { return u; }
  const ks = [...x.searchParams.keys()];
  if (ks.some((k) => TRACK.test(k))) { for (const k of ks) if (TRACK.test(k)) x.searchParams.delete(k); }
  return x.href;
}
const SOCIAL_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|twitter\.com|x\.com|pinterest\.[a-z.]+|tiktok\.com|linkedin\.com|snapchat\.com|threads\.net|whatsapp\.com|wa\.me|t\.me|telegram\.me|reddit\.com|tumblr\.com|vk\.com|weibo\.com|line\.me)$/i;
const SHARE_PATH = /sharer|share|intent\/|pin\/create|submit|sharearticle|send\?/i;
const NETWORK_NAME = /^(facebook|instagram|twitter|x|pinterest|tiktok|linkedin|snapchat|threads|whatsapp|telegram|reddit|tumblr|youtube|e-?mail|share|tweet|pin it|follow us)$/i;

// ---------------------------------------------------------------- the writer: the main part as Markdown
const BLOCK = new Set('address article aside blockquote body center dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li main menu nav ol p pre section summary table tbody td tfoot th thead tr ul'.split(' '));
const RAISED = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '–': '⁻', n: 'ⁿ' }, CENTS = /^[^\p{L}]{0,12}(?:[€$£]|\b(?:eur|usd|chf|gbp)\b)|\d[^\p{L}]{0,6}(?:[€$£]|\b(?:eur|usd|chf|gbp)\b)/iu;
// the few words a raised number stands in: its own box and the one around it, where they are short
const near = (el) => { for (const e of [el, el.up]) if (e?.kids) { const x = one(entities(textOfEl(e))); if (x.length < 40 && /[€$£]|\b(?:eur|usd|chf|gbp)\b/i.test(x)) return x; } return ''; };
// a cell without a word: the name of its picture, a box that is ticked or not, a sign by the name of its class; a sign nobody named is said to be one
const YES = /(?:^|[-_ ])(?:check(?:mark|ed)?|tick|yes|true|included|available|supported)(?:[-_ ]|$)/i, NO = /(?:^|[-_ ])(?:cross|times|xmark|x-mark|close|no|false|minus|excluded|unavailable|unsupported|not)(?:[-_ ]|$)/i;
function signOf(cell) {
  let odd = false; for (const e of elements(cell)) { const a = attrs(e); if (e === cell) { if (a['aria-label']) return one(entities(a['aria-label'])).slice(0, 80); continue; } if (e.tag === 'input' && /^(?:checkbox|radio)$/i.test(a.type || '')) return 'checked' in a ? 'yes' : 'no'; const said = one(entities(a.alt || a['aria-label'] || a.title || /<title[^>]*>([^<]{1,80})<\/title>/i.exec(e.inner || '')?.[1] || '')); if (said) return said.slice(0, 80); const k = `${a.class || ''} ${a['data-icon'] || ''}`; if (/^(?:img|svg|i|span|use)$/.test(e.tag)) { if (NO.test(k)) return 'no'; if (YES.test(k)) return 'yes'; if (e.tag !== 'span') odd = true; } }
  return odd ? '[a sign without a name]' : '';
}
const formula = (k) => one(entities(attrs(k).alttext || /<annotation[^>]*tex[^>]*>([\s\S]*?)<\/annotation>/i.exec(k.inner || '')?.[1] || String(k.inner || '').replace(/<annotation[\s\S]*?<\/annotation(?:-xml)?>/gi, '').replace(/<msup>\s*(<m\w+>[^<]*<\/m\w+>)\s*(<m\w+>[^<]*<\/m\w+>)\s*<\/msup>/gi, '$1^$2').replace(/<mfrac>\s*(<m\w+>[^<]*<\/m\w+>)\s*(<m\w+>[^<]*<\/m\w+>)\s*<\/mfrac>/gi, '$1/$2').replace(/<[^>]+>/g, ' '))).slice(0, 600);
const PILCROW = /^[¶#§🔗⚓]$|^(permalink|link to this (heading|section)|anchor|copy link)$/i;
// a word cut in two for its looks (one letter in a box of its own, a figure beside its figures) stays one word
const LABEL = new Set('span b strong em i small label mark abbr cite u bdi bdo data output q var font big ins'.split(' '));
const twoWords = (a, b) => a.trim().length > 1 && b.trim().length > 1 && /[\p{L}\p{N}:;!?)%]$/u.test(a) && /^[\p{L}\p{N}([€$£]/u.test(b) && !(/\d$/.test(a) && /^\d/.test(b));
function writer(page, base) {
  const seen = new Set(), links = [];
  const pageKey = page ? page.origin + page.pathname + page.search : '';
  const link = (href) => {
    let u; try { u = new URL(entities(String(href || '')).trim(), base); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    if (page && u.hash && u.origin + u.pathname + u.search === pageKey) return null;
    if (page && !u.hash && u.href === page.href) return null;
    const abs = cleanUrl(u.href); let x; try { x = new URL(abs); } catch { return null; }
    return { abs, short: page && x.origin === page.origin ? (x.pathname + x.search + x.hash) || '/' : abs, host: x.hostname, path: x.pathname };
  };
  const md = (el, st) => {
    let out = '', at = -1, said = '', beside = -2;
    for (const k of el.kids) {
      at++; if (!isEl(k)) { out += st.pre ? entities(k) : entities(k).replace(/[\s ]+/g, ' '); continue; }
      const t = k.tag;
      if (t === 'br') { out += st.pre ? '\n' : '\n'; continue; }
      if (t === 'img' || t === 'wbr' || t === 'hr') { if (t === 'hr') out += '\n\n'; else if (t === 'img' && st.figure && !st.link) { const x = one(entities(attrs(k).alt || '')); if (x.length > 8 && x.length < 300 && /\d/.test(x)) out += ` [image: ${x.replace(/[[\]]/g, '')}] `; } continue; }
      if (st.pre) { out += md(k, st); continue; }
      // (since 3.250) what a raised, a struck or a drawn sign says. "10<sup>-6</sup>" was written 10-6, "19<sup>99</sup> €" 1999 €, "5<sup>1</sup>/<sub>2</sub>" 51/2,
      // and a price that no longer holds stood beside the one that does as if both did
      if (t === 'sup') { const x = one(md(k, { ...st, link: true })), next = el.kids[at + 1]; if (!x) continue; if (!st.link && elements(k).some((e) => e.tag === 'a') && /^\[?[\w*†‡, ]{1,12}\]?$/.test(x)) { out += /^\d|^[a-z*†‡]$/i.test(x.replace(/^\[/, '')) ? `[^${x.replace(/[[\]]/g, '')}]` : ` ${x}`; continue; }
        if (/^\d+$/.test(x) && !isEl(next) && /^\s*[/⁄∕]\s*$/.test(String(next ?? '')) && el.kids[at + 2]?.tag === 'sub') { out += `${/\d\s*$/.test(out) ? ' ' : ''}${x}`; continue; }
        if (/^\d\d$/.test(x) && /\d$/.test(out) && CENTS.test(near(el))) { out += `.${x}`; continue; }
        out += /^(?:st|nd|rd|th|er|re|e|ème|o|a|º|ª|tm|sm|r|®|™|c)$/i.test(x) || !/[\p{L}\p{N})\]]$/u.test(out) ? x : [...x].every((c) => RAISED[c]) ? [...x].map((c) => RAISED[c]).join('') : `^${x.length > 1 ? `(${x})` : x}`; continue; }
      if (t === 'del' || t === 's' || t === 'strike') { const x = one(md(k, st)); if (x) out += ` ~~${x}~~ `; continue; }
      if (t === 'math') { const x = formula(k); if (x) out += ` $${x}$ `; continue; }
      if (t === 'time') { const x = one(md(k, st)), d = /^\d{4}-\d\d-\d\d/.exec(attrs(k).datetime || '')?.[0]; out += x && d && (!/\d/.test(x) || /\b(?:ago|today|yesterday)\b|^vor |heute|gestern/i.test(x)) ? `${x} (${d})` : x; continue; }
      if (t === 'figure') { out += `\n\n${md(k, { ...st, figure: true })}\n\n`; continue; }
      if (t.length === 2 && t[0] === 'h' && t[1] >= '1' && t[1] <= '6') {
        const x = one(md(k, { ...st, heading: true })); if (!x || PILCROW.test(x)) continue;
        out += st.link ? ` ${x} ` : `\n\n${'#'.repeat(Number(t[1]))} ${x}\n\n`; continue;
      }
      if (t === 'pre') { const code = entities(textOfEl(k)).replace(/^\n+/, '').trimEnd(); if (code.trim()) { const lang = /(?:^|\s)(?:language-|lang-|brush:\s*)([\w+#.-]+)/i.exec(`${attrs(k).class || ''} ${k.kids.find((c) => isEl(c) && c.tag === 'code') ? attrs(k.kids.find((c) => isEl(c) && c.tag === 'code')).class || '' : ''}`)?.[1] || ''; out += `\n\n\`\`\`${lang}\n${code}\n\`\`\`\n\n`; } continue; }
      if (t === 'code' || t === 'kbd' || t === 'samp') { const x = one(entities(textOfEl(k))); if (x) out += `\`${x.replace(/`/g, "'")}\``; continue; }
      if (t === 'a') {
        const x = one(md(k, { ...st, link: true }));
        if (!x || PILCROW.test(x)) continue;
        if (st.link) { out += x; continue; }
        const L = link(attrs(k).href);
        if (!L) { out += ` ${x} `; continue; }
        if (SOCIAL_HOSTS.test(L.host) && (SHARE_PATH.test(L.path + L.abs) || NETWORK_NAME.test(x))) continue;
        if (NETWORK_NAME.test(x) && SOCIAL_HOSTS.test(L.host)) continue;
        if (seen.has(L.abs)) { out += ` ${x} `; continue; }
        seen.add(L.abs); links.push({ text: x.slice(0, 120), url: L.abs, short: L.short });
        out += ` [${x.replace(/[[\]]/g, '')}](${L.short}) `; continue;
      }
      if (t === 'ul' || t === 'ol') { const l = list(k, st, t === 'ol'); if (l) out += `\n\n${l}\n\n`; continue; }
      if (t === 'li') { const x = md(k, st).trim(); if (x) out += `\n- ${x.replace(/\n+/g, ' ')}\n`; continue; }
      if (t === 'table') { out += `\n\n${table(k, st)}\n\n`; continue; }
      if (t === 'dl') { out += `\n\n${dl(k, st)}\n\n`; continue; }
      if (t === 'blockquote') { const x = tidy(md(k, st)); if (x) out += `\n\n${x.split('\n').map((l) => `> ${l}`).join('\n')}\n\n`; continue; }
      if (BLOCK.has(t) || t.includes('-')) { out += `\n\n${md(k, st)}\n\n`; continue; }
      // (since 3.280) two labels that a page lays side by side by its style alone were written as one word: "1,000 mMidnight zone", "FindThe current"
      const x = md(k, st), label = LABEL.has(t); out += (label && beside === at - 1 && twoWords(said, x) ? ' ' : '') + x; if (label) { said = x; beside = at; }
    }
    return out;
  };
  const list = (el, st, ordered) => {
    const items = []; let n = ordered && /^\d{1,6}$/.test(attrs(el).start || '') ? Number(attrs(el).start) - 1 : 0;
    const item = (k) => {
      if (ordered && /^\d{1,6}$/.test(attrs(k).value || '')) n = Number(attrs(k).value) - 1;
      const body = tidy(md(k, { ...st, depth: (st.depth || 0) + 1 })); if (!body || !/[\p{L}\p{N}]/u.test(body)) return;
      n++; const [head, ...rest] = body.split('\n').filter((l) => l.trim());
      items.push(`${ordered ? `${n}.` : '-'} ${head}${rest.length ? `\n${rest.map((l) => `  ${l}`).join('\n')}` : ''}`);
    };
    for (const k of el.kids) { if (!isEl(k)) { if (k.trim()) items.push(one(entities(k))); continue; } if (k.tag === 'li') item(k); else if (k.tag === 'ul' || k.tag === 'ol') { const l = list(k, st, k.tag === 'ol'); if (l) items.push(l.split('\n').map((x) => `  ${x}`).join('\n')); } else item(k); }
    return items.join('\n');
  };
  const table = (el, st) => {
    const rows = []; let layout = false;
    const collect = (n) => { for (const k of n.kids) { if (!isEl(k)) continue; if (k.tag === 'tr') rows.push(k); else if (k.tag === 'thead' || k.tag === 'tbody' || k.tag === 'tfoot') collect(k); } };
    collect(el);
    for (const r of rows) for (const c of r.kids) if (isEl(c) && elements(c).some((x) => x !== c && (x.tag === 'table' || /^h[1-6]$/.test(x.tag) || x.tag === 'ul' || x.tag === 'ol'))) layout = true;
    if (layout || !rows.length) return md(el, st);
    // (since 3.250) every cell stands under its own column: one that spans several columns or rows is written into each of them (a long one as ″), a sign
    // says what it means, and the title of the table stands above it
    const lines = [], open = [], cap = el.kids.find((k) => isEl(k) && k.tag === 'caption'), title = cap ? one(md(cap, st)) : '', span = (c, n) => Math.min(60, Math.max(1, Math.floor(Number(attrs(c)[n])) || 1)), again = (x) => (x.length > 40 ? '″' : x); let wide = 0;
    const grid = rows.map((r) => {
      const line = [], cells = r.kids.filter((c) => isEl(c) && (c.tag === 'td' || c.tag === 'th')); let col = 0; const held = () => { while (open[col]?.n > 0) { line[col] = again(open[col].x); open[col].n--; col++; } };
      for (const c of cells) { held(); const x = one(md(c, st)) || signOf(c), w = span(c, 'colspan'), h = span(c, 'rowspan'); for (let i = 0; i < w; i++) { line[col] = i ? again(x) : x; if (h > 1) open[col] = { n: h - 1, x }; col++; } } held();
      wide = Math.max(wide, line.length); return { line: Array.from(line, (x) => x ?? ''), one: cells.length === 1 && line.length > 1 && span(cells[0], 'colspan') >= line.length };
    });
    for (const g of grid) if (g.line.some((c) => c)) lines.push(g.one && g.line.length >= wide ? g.line[0] : g.line.join(' | '));
    return `${title ? `${title}\n` : ''}${lines.join('\n')}`;
  };
  const dl = (el, st) => {
    const out = []; let term = null;
    for (const k of el.kids) {
      if (!isEl(k)) continue;
      const x = one(md(k, st)); if (!x) continue;
      if (k.tag === 'dt') { if (term) out.push(term); term = x; } else if (k.tag === 'dd' && term && term.length <= 60) { out.push(`${term}: ${x}`); term = null; } else { if (term) out.push(term); term = null; out.push(x); }
    }
    if (term) out.push(term);
    return out.join('\n');
  };
  return { md, links };
}
// lines: trimmed, one blank line at most, list indentation and code kept
function tidy(s) {
  const out = []; let code = false;
  for (const raw of String(s).replace(/\n\s*\n/g, '\n\n').split('\n')) {
    if (/^\s*```/.test(raw)) { code = !code; out.push(raw.trim()); continue; }
    if (code) { out.push(raw.trimEnd()); continue; }
    const ind = /^( *)(?:[-*]|\d+\.) /.exec(raw)?.[1] || '';
    // (a link is written with a space on each side; none before a comma or a full stop, none inside brackets)
    const l = raw.replace(/[ \t\u00a0]+/g, ' ').replace(/ ([.,;:!?)\]])(?=\s|$)/g, '$1').replace(/([(\[]) (?=\[)/g, '$1').trim();
    out.push(l ? ind + l : '');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ---------------------------------------------------------------- the last pass over the lines
const UI_WORDS = new Set('add to cart|add to bag|add to basket|buy now|buy it now|notify me|notify me when available|quantity|decrease quantity|increase quantity|regular price|sale price|unit price|sale|new|msrp|price|was|now|from|per|each|save|choose options|select options|view details|view full details|learn more|read more|show more|show less|view more|close|open|menu|search|share|copy link|link copied|link copied to clipboard|pickup available|shipping calculated at checkout|tax included|taxes included|or|and|default title|size guide|size chart|reviews|write a review|ask a question|find similar|find similar products|similar items|sponsored|availability|color|colour|size|style|qty|button label|translation missing|loading|loading data|please wait|skip to product information|skip to content'.split('|'));
// (no word boundaries: shops write "€119,00€89,00Sale" without a space between their spans)
const PRICE_WORDS = /(regular|sale|price|unit|msrp|was|now|from|save|compare|at|per|each|off|incl|excl|tax|vat|usd|eur|gbp|aud|cad|chf|nzd|jpy|sek|nok|dkk|pln|inr)/gi;
const COOKIE = /\b(we|this (web)?site|our (web)?site) uses? cookies\b|\bcookie (policy|settings|preferences|consent)\b|\baccept (all )?cookies\b|\bmanage (cookies|consent|preferences)\b/i;
// what a page says to a browser, not to its reader
const NOTICE = /\b(update|upgrade) your browser\b|\b(javascript|js) (is )?(disabled|required|not enabled|turned off)\b|\benable javascript\b|\byour browser (is|does not|doesn't)\b|\bskip to (the )?(main |primary )?(page )?content\b|\bskip (to )?navigation\b/i;
// what a page says around its text on every site, as a whole line: feedback buttons, copy buttons, tables of contents
const CHROME_LINES = new Set('was this page helpful|was this helpful|was this article helpful|did this page help you|copy|copied|copy code|copy to clipboard|edit this page|edit on github|print|back to top|table of contents|on this page|in this article|skip to main content|skip to content|loading|loading data|loading...|please wait, we are loading chart data|yes|no|thank you for your feedback'.split('|'));
const LANGS = new Set('js javascript jsx ts tsx typescript python py bash sh shell zsh console powershell ps1 json jsonc html xml css scss sql yaml yml toml ini http text plain txt c cpp c++ csharp cs java kotlin go golang rust rs ruby rb php swift r dart lua perl diff markdown md dockerfile makefile graphql'.split(' '));
const keyOf = (l) => l.replace(/^\s*(#+ |[-*] |\d+\. |> )/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').toLowerCase().replace(/\s+/g, ' ').replace(/^[\s\p{P}]+/u, '').replace(/(?<![\s\p{P}])[\s\p{P}]+$/u, '');
function lastPass(md, { product, seen = new Set(), menus = true } = {}) {
  const lines = md.split('\n'), out = []; let code = false, prev = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```/.test(l)) {
      // a code example's label ("js", "python") written just before it: the fence says it once
      if (!code) { let j = out.length - 1; while (j >= 0 && !out[j]) j--; const w = j >= 0 ? out[j].trim().toLowerCase() : ''; if (LANGS.has(w)) { out.length = j; if (l === '```') { out.push(`\`\`\`${w}`); code = true; prev = null; continue; } } }
      code = !code; out.push(l); prev = null; continue;
    }
    if (code) { out.push(l); continue; }
    if (!l.trim()) { out.push(''); continue; }
    if (!/[\p{L}\p{N}]/u.test(l)) continue;
    const k = keyOf(l), heading = /^#/.test(l);
    if (!k) continue;
    if (k === prev) continue;
    if (product) {
      // what the page says about stock or price stays where the structured data does not say it; where both say the same,
      // the page's line goes; where they differ, both stay and the page's line says so
      const sc = stockOf(k), ec = stockClass(product.availability), cur = product.currency ? ` ${product.currency}` : '';
      const mark = (x) => { out.push(`${l} (page text; the structured data says: ${x})`); seen.add(k); prev = k; };
      if (sc) {
        if (ec === sc) continue;
        if (ec) { mark(product.availability); continue; }
      } else if (UI_WORDS.has(k)) continue;
      else if (k.length < 40 && !k.replace(PRICE_WORDS, '').replace(/[\d\s.,:/%$€£¥₹+~–-]+/g, '').trim()) {
        // a saving in per cent goes where the block states the price before, else it stays
        if (/%/.test(l)) { if (product.was != null) continue; }
        else {
          // (no currency and no cents: a gallery's counter "1 / 6", a quantity; an amount of 0 is a template's empty price)
          const am = MONEY.test(l) ? amountsOf(l).filter((x) => x > 0) : [], known = amountsKnown(product), said = product.price != null || product.low != null;
          if (!am.length) continue; // a label without an amount ("Unit price", "Sale price")
          if (said) {
            if (am.every((x) => known.has(x))) continue;
            // a line that says the same price and more (the price before, a unit price) stays as it is; one that says
            // another price stays, marked
            const stated = (product.price != null ? [product.price] : [product.low, product.high]).filter((y) => y != null).map((y) => Math.round(y * 100) / 100);
            if (!am.some((x) => stated.includes(x))) { mark(product.price != null ? `${money(product.price)}${cur}` : `${money(product.low)}–${money(product.high)}${cur}`); continue; }
          }
        }
      }
    }
    if (k.length < 500 && (COOKIE.test(k) || NOTICE.test(k))) continue;
    if (CHROME_LINES.has(k)) continue;
    if (seen.has(k) && (k.length >= 20 || heading || (product && /\d/.test(k) && k.length < 40))) continue;
    seen.add(k); prev = k; out.push(l);
  }
  if (!menus) return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // menus that slipped through a page without a main part: runs of three or more short link-only lines
  const navItem = (l) => /^(\s*[-*] |\s*\d+\. )?\[[^\]]{1,40}\]\([^)]+\)$/.test(l);
  const drop = new Set();
  for (let i = 0; i < out.length;) {
    if (!navItem(out[i])) { i++; continue; }
    let j = i, n = 0; while (j < out.length && (navItem(out[j]) || out[j] === '')) { if (out[j]) n++; j++; }
    if (n >= 3) for (let x = i; x < j; x++) drop.add(x);
    i = j;
  }
  return out.filter((_, i) => !drop.has(i)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ---------------------------------------------------------------- the lean reader
// the most markup the lean reader reads of one page (a page may weigh 2.5 MB; its text is served up to 60,000 characters):
// on a hostile page the reader takes about 0.5 s a megabyte, so it stays well inside its helper's 3 s
export const LEAN_MAX = 1_500_000;
export function leanMarkdown(html, base, { product: wantProduct = true, max = LEAN_MAX } = {}) {
  // (since 26.11.2026) a page's own NUL bytes go first: none of them reaches an answer
  html = String(html || '').replace(/\u0000/g, '');
  let page; try { page = new URL(base); } catch { page = null; }
  const root = parseHtml(html, { max }), order = measure(root);
  const body = order.find((n) => n.tag === 'body') || root, h1 = headingOf(root);
  const product = wantProduct ? productOf(html, base, { heading: h1 ? one(entities(textOfEl(h1))) : null }) : null;
  // what must stay: the heading, the main part, and every box that holds one of them
  const keep = new Set();
  const hold = (n) => { for (let x = n; x; x = x.up) keep.add(x); };
  if (h1) hold(h1);
  for (const n of order) if (n.tag === 'main' || /^main$/i.test(attrs(n).role || '')) hold(n);
  const handle = product?.handle, other = (href) => { const m = /\/products\/([^/?#]+)/.exec(String(href || '')); return !!m && safeDecode(m[1]) !== handle; };
  const bodyLen = body.len || 1;
  if (product) {
    // the product's own text holds its place: the box that shows the start of its description stays, like the heading
    const probe = keyOf(product.probe || '').slice(0, 32);
    if (probe.length >= 20) for (const n of order) { if (n.kids.some((k) => !isEl(k) && keyOf(entities(k)).includes(probe))) { hold(n); break; } }
    // other products in a box: how many links lead to them, and how much of the box's text they are (from the leaves up)
    for (let i = order.length - 1; i >= 0; i--) { const n = order[i]; let c = 0, l = 0; if (n.tag === 'a' && other(attrs(n).href)) { c = 1; l = n.len || 0; } else for (const k of n.kids) if (isEl(k)) { c += k.op || 0; l += k.opl || 0; } n.op = c; n.opl = l; }
  }
  // Shopify's own themes (Dawn and the themes made from it) write every price box and badge and let the price's state
  // classes show the right ones (component-price.css): the others are hidden from a person, so they are left out here too
  for (const n of order) {
    const c = attrs(n).class; if (!c || !/(?:^|\s)price(?:\s|$)/.test(c)) continue;
    const cls = c.split(/\s+/), sale = cls.includes('price--on-sale'), out = cls.includes('price--sold-out');
    if (cls.includes('price--unavailable')) { n.hide = true; continue; }
    for (const k of elements(n)) {
      const kc = k === n ? null : attrs(k).class; if (!kc || !kc.includes('price__')) continue;
      const ks = kc.split(/\s+/), has = (x) => ks.includes(x);
      if ((has('price__sale') && !sale) || (has('price__regular') && sale) || (has('price__badge-sale') && !sale) || (has('price__badge-sold-out') && !out) || (has('price__availability') && !out)) k.hide = true;
    }
  }
  const prune = (n, inMain) => {
    n.kids = n.kids.filter((k) => {
      if (!isEl(k)) return true;
      const t = k.tag;
      if (DROP_TAGS.has(t)) { if (/^(?:svg|input|picture|label|output)$/.test(t)) for (let e = k.up, i = 0; e && i < 6; e = e.up, i++) if (e.tag === 'td' || e.tag === 'th') return true; return keep.has(k) && t !== 'script' && t !== 'style'; } // (a drawn sign in a cell is the word of that cell)
      if (!keep.has(k)) {
        if (t === 'nav' || t === 'menu') return false;
        // the site's frame goes; inside the main part a header is a section's title, and an aside or a footer a note
        // ("Caution: this cannot be undone"), kept unless it is mostly links
        if (t === 'aside' || t === 'footer' || t === 'header') { if (!inMain || (t !== 'header' && linky(k))) return false; }
        if (k.hide || hiddenEl(k)) return false;
        const o = attrs(k);
        if (o.role && (ROLE_ALWAYS.test(o.role) || (ROLE_FRAME.test(o.role) && (!inMain || linky(k))))) return false;
        const kind = k.len < bodyLen * 0.5 ? boxKind(boxNames(k)) : null;
        if (kind === 'ui' || (kind === 'tip' && !fullSentence(entities(textOfEl(k)))) || (kind === 'frame' && (!inMain || linky(k))) || (kind === 'shop' && product)) return false;
        if (product && t === 'form' && /\/cart(\/add)?\b/i.test(o.action || '')) return false;
        // a box of other products (recommendations, "complete the look", a grid): two or more links to them that are a fifth
        // of its text, or four and more
        if (product && k.len < bodyLen * 0.5 && k.op >= 2 && (k.op >= 4 || k.opl >= k.len * 0.2)) return false;
      }
      prune(k, inMain || t === 'main' || t === 'article' || /^main$/i.test(attrs(k).role || ''));
      return true;
    });
  };
  prune(body, false);
  const left = measure(body);
  // the main part: main (or role=main), else the largest article, else the body
  const big = (n) => n && n.len >= 200 && n.len >= body.len * 0.2;
  let mainEl = null, art = null;
  for (const n of left) {
    if ((n.tag === 'main' || /^main$/i.test(attrs(n).role || '')) && (!mainEl || n.len > mainEl.len)) mainEl = n;
    if (n.tag === 'article' && (!art || n.len > art.len)) art = n;
  }
  const region = big(mainEl) ? mainEl : big(art) ? art : body;
  const w = writer(page, base);
  let md = tidy(w.md(region, {}));
  // the heading stands first, also when the page put it outside its main part
  const inRegion = (n) => { for (let x = n; x; x = x.up) if (x === region) return true; return false; };
  if (h1 && !inRegion(h1)) { const x = one(entities(textOfEl(h1))); if (x) md = `# ${x}\n\n${md}`; }
  // the essentials, under the page's own heading; what the page says after them is said once, without the shop's chatter
  const head = product ? essentialsMd(product, { heading: h1 ? one(entities(textOfEl(h1))).slice(0, 200) : null }) : '';
  const rest = lastPass(md, { product, seen: new Set(head.split('\n').map(keyOf).filter(Boolean)), menus: region === body });
  const md2 = [head, rest].filter(Boolean).join('\n\n');
  // the links the Markdown still carries (a menu left out takes its links with it), each as a full address
  // (one walk over the Markdown: after each "](" the address runs to a ")" before the next space)
  const shorts = new Set(w.links.map((l) => l.short)), kept = new Set(), word = /\S*/y;
  for (let i = md2.indexOf(']('); i >= 0; i = md2.indexOf('](', i + 2)) {
    word.lastIndex = i + 2; const tail = word.exec(md2)[0];
    for (let j = tail.indexOf(')'); j >= 0; j = tail.indexOf(')', j + 1)) { const c = tail.slice(0, j); if (shorts.has(c)) kept.add(c); }
  }
  return { md: md2, links: w.links.filter((l) => kept.has(l.short)).map(({ text, url }) => ({ text, url })), product, cut: root.cut || undefined };
}
