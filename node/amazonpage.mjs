// Mare Liberum · Amazon is never read (since 3.109): a deal check given an Amazon product link sends no request to Amazon.
// Amazon does not let AI assistants read its pages (its robots.txt shuts out ChatGPT-User, Claude-User, Perplexity-User and
// others), so a read would only fail and its error would sound as if the page were broken. The check says why instead, keeps
// the product's ASIN as a plain field, and never follows a short link (a.co, amzn.to, amzn.eu, amzn.asia, amzn.com): a short
// link is not opened, so the person is asked for the whole link or the product's name. No Amazon price is ever stated here.
// This module imports nothing, so every door may use it.
export const AMAZON_PAGE = Object.freeze({
  reason: 'amazon-blocks-ai-agents',
  says: 'Amazon does not let AI assistants read its pages, so its price was not checked here',
  short: 'The short link was not opened; paste the whole product link or the product\'s name',
});

// every amazon.<tld>, the two-part country domains among them (amazon.co.uk, amazon.com.au …), and Amazon's short links
const AMAZON_HOST = /(^|\.)amazon\.(?:[a-z]{2,3}|(?:co|com)\.[a-z]{2})$/;
const AMAZON_SHORT = /(^|\.)(?:a\.co|amzn\.(?:to|com|eu|asia))$/;

// the host of a link, lower case and without www., or null
const hostOf = (u) => { try { return new URL(/^https?:\/\//i.test(String(u)) ? String(u) : `https://${u}`).hostname.replace(/^www\./, '').toLowerCase(); } catch { return null; } };

// the kind of Amazon address a link is: 'page' (amazon.<tld>), 'short' (a short link), or null for any other host
export function amazonKind(u) {
  const h = hostOf(u); if (!h) return null;
  return AMAZON_HOST.test(h) ? 'page' : AMAZON_SHORT.test(h) ? 'short' : null;
}

// the ASIN a page link carries (/dp/<ASIN>, /gp/product/<ASIN>, /gp/aw/d/<ASIN>), or null; it is a field, never a search
export function asinOf(u) {
  let p = ''; try { p = new URL(/^https?:\/\//i.test(String(u)) ? String(u) : `https://${u}`).pathname; } catch { return null; }
  const m = p.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/asin)\/([A-Z0-9]{10})(?:[/?]|$)/i);
  return m ? m[1].toUpperCase() : null;
}

// the page a deal check reports for an Amazon link without reading it, or null for any other link: the same fields as a page
// that was read (url, asked, host, read, error), with read false, the reason and, for a page link, its ASIN
export function amazonPage(u) {
  const kind = amazonKind(u); if (!kind) return null;
  const host = hostOf(u), asin = kind === 'page' ? asinOf(u) : null;
  return { url: String(u), asked: String(u), host, read: false, reason: AMAZON_PAGE.reason, ...(kind === 'short' ? { short: true } : {}), ...(asin ? { asin } : {}), error: AMAZON_PAGE.says };
}
