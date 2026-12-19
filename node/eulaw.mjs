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
// the short name of a known act for a title ("GDPR"), else its CELEX number
export const shortOf = (celex) => { const a = EU_ACTS.find((x) => x.celex === celex); return a ? (/\(([^)]+)\)\s*$/.exec(a.name)?.[1] || a.name) : celex; };
const ARTICLE = /(?<![\p{L}])(?:art(?:icle|ikel)?\.?|§)\s*(\d{1,3})(?![\p{N}])/iu;

// (since 3.213) what people ask about without knowing the article: the subject, in their words, to the article that says it
// (since 3.248) two questions that every act answers in one place: since when it applies, and how high its fines go. "Does the AI Act apply from
// August 2026" had brought articles on age checks
const SINCE = /(?:appl(?:y|ies|icable|ication)|in force|takes? effect|gilt|gelten|anwendbar|anzuwenden|in kraft)[^.]*(?<!\p{L})(?:when|from|since|until|date|starts?|20\d\d|ab|seit|wann)(?!\p{L})|(?<!\p{L})(?:when|since when|ab wann|seit wann|wann)(?!\p{L})[^.]*(?:appl(?:y|ies|icable)|in force|takes? effect|gilt|gelten|anwendbar|in kraft)/iu;
const HIGHEST = /(?:maximum|highest|upper limit|how (?:high|large|much)|up to|höchst\p{L}*|maximal\p{L}*|wie hoch)[^.]*(?:fines?|penalt(?:y|ies)|bußgeld\p{L}*|geldbuße\p{L}*|strafe\p{L}*)/iu;
const SUBJECTS = Object.freeze({
  '32016R0679': [[33, /(?:breach|datenpanne|datenschutzverletzung)[^.]*(?:notif|report|hours|72|authority|deadline|meld|frist|stunden)|(?:notif|report|72|deadline|meld|frist)[^.]*(?:breach|datenpanne|datenschutzverletzung)/iu], [17, /right to (?:erasure|be forgotten)|recht auf (?:löschung|vergessenwerden)/iu], [15, /right of access|auskunftsrecht/iu], [20, /portab(?:le|ility)|datenübertragbarkeit/iu], [35, /impact assessment|folgenabschätzung|(?<!\p{L})dpia(?!\p{L})/iu], [30, /records? of processing|verarbeitungsverzeichnis/iu], [28, /processor (?:agreement|contract)|auftragsverarbeit/iu], [6, /(?:lawful|legal) basis|rechtsgrundlage/iu], [83, HIGHEST], [99, SINCE]],
  '32024R1689': [[50, /(?:told|informed?|inform|disclos\p{L}*|transparen\p{L}*|kennzeichn\p{L}*)[^.]*(?:interact\p{L}*|chatbots?|people|persons?|deep ?fakes?|ai system|article|artikel|obligations?|duty|pflicht\p{L}*)|(?:interact\p{L}*|chatbots?|deep ?fakes?)[^.]*(?:told|inform\p{L}*|disclos\p{L}*|transparen\p{L}*|kennzeichn\p{L}*)/iu], [5, /prohibited (?:ai )?practices|verbotene praktiken/iu], [4, /ai literacy|ki-kompetenz/iu], [6, /classification[^.]*high.risk|which[^.]*high.risk/iu], [53, /(?:general.purpose|gpai)[^.]*(?:obligations?|providers?)/iu], [99, /penalt(?:y|ies)|bußgeld\p{L}*/iu], [99, HIGHEST], [113, SINCE]],
  '32022R2065': [[74, HIGHEST], [93, SINCE]], '32022R1925': [[30, HIGHEST], [54, SINCE]], '32023R2854': [[50, SINCE]], '32022R2554': [[64, SINCE]], '32024R2847': [[64, HIGHEST], [71, SINCE]], '32023R1114': [[149, SINCE]], '32022L2555': [[34, HIGHEST]],
});
// the act and the article a task names ("text of the GDPR article 17", "DSGVO Art. 17"); null when it names none of the acts
export function actOf(text) {
  const t = String(text || ''), a = EU_ACTS.find((x) => x.says.test(t) || x.short?.test(t));
  if (!a) return null;
  const m = ARTICLE.exec(t);
  const by = m ? null : (SUBJECTS[a.celex] || []).find(([, re]) => re.test(t));
  return { celex: a.celex, name: a.name, ...(m ? { article: Number(m[1]) } : by ? { article: by[0], by: 'subject' } : {}) };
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

// (since 3.187) the articles of an act in their order, each with its heading: what the page of the act lists
export function articlesOf(xhtml) {
  const s = String(xhtml || ''), out = [], re = /<div[^>]*\bid="art_(\d+)"/g; let m;
  const marks = []; while ((m = re.exec(s))) marks.push([Number(m[1]), m.index]);
  for (let i = 0; i < marks.length; i++) {
    const part = s.slice(marks[i][1], i + 1 < marks.length ? marks[i + 1][1] : marks[i][1] + 4000);
    const t = /class="oj-sti-art"[^>]*>([\s\S]*?)<\/p>/.exec(part);
    const title = t ? t[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) : '';
    if (!out.some((x) => x.n === marks[i][0])) out.push({ n: marks[i][0], title });
  }
  return out;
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
    m = { at: now, body: r.body, url: r.url || cellarUrl(celex), title: (/<title>([^<]*)<\/title>/i.exec(r.body)?.[1] || '').trim(), articles: articlesOf(r.body) };
    if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value);
    memo.set(celex, m);
  }
  const known = EU_ACTS.find((x) => x.celex === celex), head = known ? known.name : celex;
  if (article != null) {
    const part = articleOf(m.body, article);
    if (!part) return { status: 404, error: `${head} has no Article ${article} in its official text` };
    const i = m.articles.findIndex((x) => x.n === article), near = { prev: i > 0 ? m.articles[i - 1].n : undefined, next: i >= 0 && i + 1 < m.articles.length ? m.articles[i + 1].n : undefined };
    return { status: 200, celex, article, name: head, heading: i >= 0 ? m.articles[i].title || undefined : undefined, markdown: tidy(toMarkdown(part, m.url)), ...near, articles: m.articles.length, source: m.url, eurlex: eurlexUrl(celex) };
  }
  const md = tidy(toMarkdown(m.body, m.url));
  return { status: 200, celex, name: head, markdown: md.slice(0, 60_000), truncated: md.length > 60_000 || undefined, articles: m.articles, source: m.url, eurlex: eurlexUrl(celex) };
}

// (since 3.187) the map of the pages of EU law for search engines: the list, each act and each of its articles. The acts are read
// three at a time; an act the archive does not give today is left out of the map until it does. Made at most once a day.
let lawMapMemo = null;
export async function lawMap(base, { get = grab, now = Date.now() } = {}) {
  if (lawMapMemo && now - lawMapMemo.at < MEMO_MS && lawMapMemo.base === base) return lawMapMemo.xml;
  const urls = [`${base}/law/eu`], acts = [...EU_ACTS];
  for (let i = 0; i < acts.length; i += 3) {
    const got = await Promise.all(acts.slice(i, i + 3).map((x) => lawText(x.celex, { get, now }).catch(() => null)));
    got.forEach((r, k) => { if (r?.status !== 200) return; const c = acts[i + k].celex; urls.push(`${base}/law/eu/${c}`); for (const a of r.articles || []) urls.push(`${base}/law/eu/${c}/${a.n}`); });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`;
  if (urls.length > 1) lawMapMemo = { at: now, base, xml };
  return xml;
}
