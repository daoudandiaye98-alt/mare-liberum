// (since 3.186.2) the official text of an EU act, one article at a time
// EUR-Lex answers readers like agents with a challenge page and no text; the EU Publications Office (its Cellar) keeps the same
// official text under the act's CELEX number and gives it to a reader that asks for XHTML in one language. /law/eu/{celex}
// reads it there, cuts out the article asked for (?article=17) and answers it as Markdown with its source. Nothing is rewritten.
import { grab } from './check.mjs';
import { toMarkdown } from './reader.mjs';

export const EU_LAW_UA = 'MareLiberum-Reader/1.0 (+https://mareliberum.dev/read; reads one page for an agent and follows robots.txt)';
// the acts agents ask for by name, with the names they use; any other act is reached by its CELEX number
export const EU_ACTS = Object.freeze([
  { celex: '32016R0679', name: 'General Data Protection Regulation (GDPR)', says: /(?<![\p{L}])(?:gdpr|dsgvo|rgpd|general data protection regulation|datenschutz-grundverordnung)(?![\p{L}])/iu },
  { celex: '32024R1689', name: 'Artificial Intelligence Act (AI Act)', says: /(?<![\p{L}])(?:eu ai act|ai act|artificial intelligence act|ki-verordnung|ki-vo)(?![\p{L}])/iu },
  { celex: '32022R2065', name: 'Digital Services Act (DSA)', says: /(?<![\p{L}])(?:digital services act|gesetz über digitale dienste)(?![\p{L}])/iu, short: /(?<![\p{L}])DSA(?![\p{L}])/u },
  { celex: '32022R1925', name: 'Digital Markets Act (DMA)', says: /(?<![\p{L}])(?:digital markets act|gesetz über digitale märkte)(?![\p{L}])/iu, short: /(?<![\p{L}])DMA(?![\p{L}])/u },
  { celex: '32022L2555', name: 'NIS 2 Directive', says: /(?<![\p{L}])(?:nis ?2|nis2 directive)(?![\p{L}])/iu },
  { celex: '32023R2854', name: 'Data Act', says: /(?<![\p{L}])(?:eu data act|data act|datenverordnung)(?![\p{L}])/iu },
  { celex: '32022R2554', name: 'Digital Operational Resilience Act (DORA)', says: /(?<![\p{L}])(?:digital operational resilience act)(?![\p{L}])/iu, short: /(?<![\p{L}])DORA(?![\p{L}])/u },
  { celex: '32024R2847', name: 'Cyber Resilience Act (CRA)', says: /(?<![\p{L}])(?:cyber resilience act|cyberresilienz-verordnung)(?![\p{L}])/iu },
  { celex: '32023R1114', name: 'Markets in Crypto-Assets Regulation (MiCA)', says: /(?<![\p{L}])(?:markets in crypto-assets)(?![\p{L}])/iu, short: /(?<![\p{L}])MiCA(?![\p{L}])/iu },
  { celex: '32014R0910', name: 'eIDAS Regulation', says: /(?<![\p{L}])(?:eidas)(?![\p{L}])/iu },
  { celex: '32019L0882', name: 'European Accessibility Act', says: /(?<![\p{L}])(?:european accessibility act|barrierefreiheitsrichtlinie)(?![\p{L}])/iu },
  { celex: '32022L2464', name: 'Corporate Sustainability Reporting Directive (CSRD)', says: /(?<![\p{L}])(?:csrd|corporate sustainability reporting directive)(?![\p{L}])/iu },
]);
export const CELEX = /^3\d{4}[RLDF]\d{4}$/;
const ARTICLE = /(?<![\p{L}])(?:art(?:icle|ikel)?\.?|§)\s*(\d{1,3})(?![\p{N}])/iu;

// the act and the article a task names ("text of the GDPR article 17", "DSGVO Art. 17"); null when it names none of the acts
export function actOf(text) {
  const t = String(text || ''), a = EU_ACTS.find((x) => x.says.test(t) || x.short?.test(t));
  if (!a) return null;
  const m = ARTICLE.exec(t);
  return { celex: a.celex, name: a.name, ...(m ? { article: Number(m[1]) } : {}) };
}

// the Official Journal sets its lettered points as two-column tables; read as Markdown they are cells, written back as points
export const tidy = (md) => String(md || '').replace(/(?:^|\n)\|\n\n(\([a-z0-9ivx]{1,6}\))\n\n\|\n\n/g, '\n$1 ').replace(/\n\|\s*(?=\n|$)/g, '').replace(/\n{3,}/g, '\n\n').trim();

// one article out of the act's XHTML: its subdivision, up to the next one of the same kind
export function articleOf(xhtml, n) {
  const s = String(xhtml || ''), start = s.search(new RegExp(`<div[^>]*\\bid="art_${n}"`));
  if (start < 0) return null;
  const rest = s.slice(start + 10), next = rest.search(/<div[^>]*\bid="(?:art_\d+"|anx_|cpt_|tis_|sct_|prt_|fnp_)|<div[^>]*class="oj-final"/);
  return s.slice(start, next < 0 ? s.length : start + 10 + next);
}

const memo = new Map(), MEMO_MS = 24 * 3600_000, MEMO_MAX = 24;
export const cellarUrl = (celex) => `https://publications.europa.eu/resource/celex/${celex}`;
export const eurlexUrl = (celex) => `https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:${celex}`;

// the act's text (or one article of it) as Markdown; { error } when the archive does not answer or has no such article
export async function lawText(celex, { article = null, get = grab, now = Date.now() } = {}) {
  if (!CELEX.test(String(celex || ''))) return { status: 400, error: 'give the act by its CELEX number, such as 32016R0679 for the GDPR' };
  let m = memo.get(celex);
  if (!m || now - m.at > MEMO_MS) {
    const r = await get(cellarUrl(celex), { max: 4_000_000, ms: 15000, ua: EU_LAW_UA, lang: 'en' });
    if (!r?.status || r.status >= 400 || !/xhtml|html/i.test(r.type || '')) return { status: 502, error: `the EU Publications Office did not give the text of ${celex} (it answered ${r?.status || 'nothing'})` };
    m = { at: now, body: r.body, url: r.url || cellarUrl(celex), title: (/<title>([^<]*)<\/title>/i.exec(r.body)?.[1] || '').trim() };
    if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value);
    memo.set(celex, m);
  }
  const known = EU_ACTS.find((x) => x.celex === celex), head = known ? known.name : celex;
  if (article != null) {
    const part = articleOf(m.body, article);
    if (!part) return { status: 404, error: `${head} has no Article ${article} in its official text` };
    return { status: 200, celex, article, name: head, markdown: tidy(toMarkdown(part, m.url)), source: m.url, eurlex: eurlexUrl(celex) };
  }
  const md = tidy(toMarkdown(m.body, m.url));
  return { status: 200, celex, name: head, markdown: md.slice(0, 60_000), truncated: md.length > 60_000 || undefined, source: m.url, eurlex: eurlexUrl(celex) };
}
