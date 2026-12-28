// Mare Liberum · the pages of the fix kit (since 3.151): the offer with a free preview, the page after payment (which website)
// and the delivery (the files, where they go, the check again). The files themselves come from node/fixkit.mjs.
import { page, esc } from './pages.mjs';
import { FIX } from './fixkit.mjs';

const eur = (c) => `${(c / 100).toFixed(0)} €`;
const PRICE = `${eur(FIX.cents)}, once, for one website`;
export const fixOffer = (base) => ({
  what: 'Agent-readiness fix kit: the files that let AI assistants and AI search read your website, made for your site from its own pages, with the score the check reckons after you install them',
  price_eur: (FIX.cents / 100).toFixed(2), price: PRICE, customers: 'business customers only (Unternehmer within the meaning of § 14 BGB); the order page asks for this before the payment page',
  delivers: ['robots.txt: only the assistants and AI search crawlers it turns away today are let in; every other rule stays as it is, training crawlers keep your answer',
    'llms.txt written from up to 10 pages of your site (a Claude model writes the summary when the node has one; every line is held to the pages read)',
    'structured data (JSON-LD: Organization and WebSite) from what your site publishes, when it has none',
    'sitemap.xml when the site has none; a meta description for the home page when it has none',
    'INSTALL.md: where each file goes on your platform (Shopify, WordPress, Wix, Squarespace, Webflow, Next.js, Framer, Ghost or a plain server)',
    'the check before and the score the files lead to, reckoned with the check\'s own weights; check again on the delivery page as often as you like for 30 days'],
  within: 'right after payment: the page Stripe brings you back to asks for the website and shows the files within a minute',
  not: 'It does not promise a ranking, traffic, citations by any assistant or revenue. Whether an AI operator follows robots.txt is its own decision. A wall in front of the site (a firewall or bot protection) is named, not removed.',
  preview: `${base}${FIX.door}?site=<your website>`, buy: `${base}/c/fix?from=fix`, terms: `${base}/terms#s4`, agb: `${base}/de/agb#s4`,
});

const scoreBox = (k) => `<p class="pulse">Now <b>${esc(String(k.before.score ?? '–'))}</b> of 100 (${esc(String(k.before.grade ?? '–'))}) → with the files <b>${esc(String(k.after.score))}</b> (${esc(k.after.grade)})</p>`;
const fileList = (k) => `<ul>${Object.entries(k.files).map(([n, c]) => `<li><code>${esc(n)}</code> · ${esc(String(typeof c === 'string' ? c.length : c?.chars ?? 0))} characters</li>`).join('')}</ul>`;
const leftList = (k) => (k.after.left.length ? `<p>What files cannot fix (the check says how): ${k.after.left.map((p) => esc(p.title)).join(' · ')}</p>` : '');

// the offer, with a free preview of one site (the files' names and the score they lead to; the files come after payment)
export function fixPage(base, { site = '', kit = null, error = null, press = false } = {}) {
  const o = fixOffer(base);
  let preview = '';
  if (error) preview = `<div class="box"><p>${esc(error)}</p></div>`;
  // (since 3.268) a link that was followed makes no preview: the button asks for it (ask=1), and the page says so
  else if (press && site && !kit) preview = `<div class="box" id="press"><p>Press <b>Free preview</b> and the kit reads <b>${esc(site)}</b> now: which files it would write, and the score they lead to. Nothing is charged.</p></div>`;
  else if (kit && !kit.worth) preview = `<div class="box"><h2>${esc(kit.host)}</h2>${scoreBox(kit)}<p><b>You do not need the kit.</b> The files would add ${esc(String(kit.gain))} points: what is missing is no file the kit can write.</p>${leftList(kit)}<p><a href="/check/${esc(kit.host)}">The full check</a></p></div>`;
  else if (kit) preview = `<div class="box"><h2>${esc(kit.host)}</h2>${scoreBox(kit)}<p>The kit for this site: ${kit.pages_read} pages read, platform ${esc(kit.platform)}.</p>${fileList(kit)}${kit.robots.opened.length ? `<p>robots.txt would let in: ${esc(kit.robots.opened.join(', '))}.</p>` : ''}${kit.robots.wall ? `<p>${esc(kit.robots.note)}</p>` : ''}${leftList(kit)}
<p><a class="tag" href="/c/fix?from=fix&amp;ref=${esc(encodeURIComponent(kit.host))}" rel="nofollow">Get the files for ${esc(kit.host)} · ${esc(eur(FIX.cents))}</a></p><p><small>After payment you name the website again; the files are made then, from the pages as they stand.</small></p></div>`;
  const body = `<h1>Agent-readiness fix kit</h1>
<p class="pulse">The files that let AI assistants and AI search read your website, made for your site from its own pages. ${esc(PRICE)}, for businesses.</p>
<form method="get" action="${FIX.door}"><p><label>Your website <input name="site" value="${esc(site)}" placeholder="example.com" required style="width:60%;font:1rem system-ui;padding:.5rem"></label> <input type="hidden" name="ask" value="1"><button type="submit">Free preview</button></p></form>
${preview}
<h2>What you get</h2><ul>${o.delivers.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
<p><b>When:</b> ${esc(o.within)}.</p><p><small>${esc(o.not)}</small></p>
<p><a class="tag" href="/c/fix?from=fix" rel="nofollow">Order the fix kit · ${esc(eur(FIX.cents))}</a></p>
<p><small>Business customers only (§ 14 BGB). Gemäß § 19 UStG wird keine Umsatzsteuer berechnet. Terms: <a href="/terms#s4">§ 4</a> (<a href="/de/agb#s4">AGB § 4</a>) · prices: <a href="/de/preise">/de/preise</a> · the check alone is free: <a href="/check">/check</a></small></p>`;
  return page(base, FIX.door, 'Agent-readiness fix kit · Mare Liberum', 'The files that let AI assistants and AI search read your website: robots.txt, llms.txt, structured data and a sitemap, made for your site, with the score they lead to.', body, null, '/og.png', site ? { robots: 'noindex, follow' } : {});
}

// after payment: which website (asked once; the payment then belongs to it)
export function fixAskPage(base, session, error = null, site = null) {
  const body = `<h1>Thank you: which website?</h1>
${error ? `<div class="box"><p>${esc(error)}</p></div>` : ''}
<p>Your payment is confirmed. Name the website the files are for; the kit reads it now and shows the files within a minute. The payment belongs to this one website.</p>
<form method="post" action="${FIX.paid}"><input type="hidden" name="session" value="${esc(session)}"><p><label>Website <input name="site" required placeholder="example.com" value="${esc(site || '')}" style="width:60%;font:1rem system-ui;padding:.5rem"></label> <button type="submit">Make the files</button></p></form>
<p><small>Questions: <a href="mailto:oroborosdesign@gmail.com">oroborosdesign@gmail.com</a></small></p>`;
  return page(base, FIX.paid, 'Your fix kit · Mare Liberum', 'Name the website for your fix kit.', body, null, '/og.png', { robots: 'noindex, nofollow' });
}

// the delivery: the files, where they go, the check again
export function fixDeliveryPage(base, token, order) {
  const k = order.kit, d = `${FIX.delivery}/${token}`, live = order.checks?.[0];
  const files = Object.entries(k.files).map(([n, c]) => `<h3><code>${esc(n)}</code> · <a href="${d}/${esc(n)}" download>download</a></h3><textarea readonly rows="${Math.min(18, c.split('\n').length + 1)}" style="width:100%;font:.85rem ui-monospace,monospace" onclick="this.select()">${esc(c)}</textarea>`).join('');
  const body = `<h1>Your fix kit for ${esc(k.host)}</h1>
${scoreBox(k)}
${live ? `<p class="pulse">Checked again ${esc(String(live.at).slice(0, 16).replace('T', ' '))} UTC: <b>${esc(String(live.score))}</b> (${esc(live.grade)})</p>` : ''}
<p>Made ${esc(String(k.at).slice(0, 10))} from ${k.pages_read} pages of the site; words by ${esc(k.words.by)}. Keep this page's address: it is your access (30 days of checks, the files for ${FIX.keepDays} days).</p>
<form method="post" action="${d}/check"><p><button type="submit">Check again</button> <small>after you installed the files (up to ${FIX.rechecksPerDay} times a day)</small></p></form>
${leftList(k)}
<h2>The files</h2>${files}
<p><small>Paid: EUR ${esc((FIX.cents / 100).toFixed(2))} through Stripe; your invoice comes from Stripe by e-mail. Questions: <a href="mailto:oroborosdesign@gmail.com">oroborosdesign@gmail.com</a> · terms: <a href="/terms#s4">§ 4</a></small></p>`;
  return page(base, d, `Fix kit for ${k.host} · Mare Liberum`, `The files for ${k.host}.`, body, null, '/og.png', { robots: 'noindex, nofollow' });
}
