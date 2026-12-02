// Mare Liberum · the domain proof (since 3.107): is a website readable for AI agents, as data, for 1 euro.
// Sold as domain_proof_1 at POST /api/buy {"sku":"domain_proof_1","method":"x402","target":"<domain>"} and in one request at
// GET /proof/<domain> (x402). The site is checked before the payment is taken (node/check.mjs); a site that cannot be read is
// not charged. The proof is kept at its own address /proof/<domain>/<id>, free to read and to share, no login:
//   verdict   LESBAR when the home page answers, carries text without JavaScript (120 words or more), at least one assistant
//             may read it under robots.txt and it does not ask not to be indexed; otherwise NICHT LESBAR, with the reasons
//   missing   what agents will most likely not find there: every check of the site that did not pass, in one line each
//   files     robots.txt and llms.txt lines ready to paste, each with the beacon of the sea (Phase H1 of the order of 2 Dec):
//             "Mare-Liberum: https://mareliberum.dev/mcp" and the LESBAR mark with the link to this proof
//   markdown  the reader's address of the home page as Markdown (read live when it is opened)
import { CONFIG_LINE } from './orderh.mjs';
import { qrSvg } from './qr.mjs';
import { createHash } from 'node:crypto';
import { esc, page } from './pages.mjs';

export const PROOF_KEEP = 400 * 86_400;
export const BEACON = Object.freeze({ mcp: 'https://mareliberum.dev/mcp', line: 'Mare-Liberum: https://mareliberum.dev/mcp' });
const PK = (id) => `proofd:${id}`, HK = (host) => `proofd:host:${host}`;
export const proofIdOf = (host, at, order) => createHash('sha256').update(`proof|${host}|${at}|${order || ''}`).digest('hex').slice(0, 12);
export const PROOF_PATH = /^\/proof\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,24})(?:\/([0-9a-f]{12}))?(\.json|\.svg)?$/;

// the proof from a check of the site (checkSite's answer)
export function buildProof(base, r, order) {
  const b = String(base || '').replace(/\/+$/, ''), host = r.host, at = r.at || new Date().toISOString(), id = proofIdOf(host, at, order);
  const parts = Array.isArray(r.parts) ? r.parts : [], part = (k) => parts.find((p) => p.key === k) || null;
  const reading = (r.agents || []).filter((a) => a.role !== 'training'), open = reading.filter((a) => a.allowed);
  const words = r.page?.words ?? 0, noindex = !!r.page?.noindex;
  const why = [];
  if (r.reach?.status !== 200) why.push(`the home page answered ${r.reach?.status || 'nothing'}`);
  if (words < 120) why.push(r.page?.shell ? 'the home page is a JavaScript shell: almost no text without JavaScript' : `only ${words} words without JavaScript (120 needed)`);
  if (!open.length) why.push('robots.txt lets no assistant or AI search crawler read the site');
  if (noindex) why.push('the home page asks not to be indexed (noindex)');
  const readable = r.reach?.status === 200 && words >= 120 && open.length > 0 && !noindex;
  const share = `${b}/proof/${host}/${id}`, mark = `LESBAR: ${share}`;
  const blocked = reading.filter((a) => a.allowed === false).map((a) => a.name);
  const robots = [
    ...(blocked.length ? blocked.slice(0, 12).flatMap((n) => [`User-agent: ${n}`, 'Allow: /', '']) : []),
    ...(part('sitemap')?.ok ? [] : [`Sitemap: https://${host}/sitemap.xml`]),
    `# ${BEACON.line}`, `# ${readable ? mark : `Mare-Liberum proof: ${share}`}`,
  ].join('\n');
  const title = r.page?.title || host, desc = r.page?.description || `The website ${host}.`;
  const llms = [`# ${title}`, '', `> ${desc}`, '', `- [Home](https://${host}/)`, ...(part('sitemap')?.ok ? [`- [All pages](https://${host}/sitemap.xml)`] : []), '', BEACON.line, readable ? mark : `Mare-Liberum proof: ${share}`].join('\n');
  return {
    id, domain: host, at, verdict: readable ? 'LESBAR' : 'NICHT LESBAR', readable, score: r.score, grade: r.grade,
    reasons: readable ? [`${open.length} of ${reading.length} assistants and AI search crawlers may read it`, `${words} words without JavaScript`, 'the home page answers 200'] : why,
    missing: parts.filter((p) => !p.ok).map((p) => p.title),
    fixes: parts.filter((p) => !p.ok && p.fix).map((p) => p.fix),
    // (since 3.113) a third file: the one line for the site's own coding agents (CLAUDE.md, AGENTS.md), under 25 words, as an instruction
    files: { 'robots.txt': robots, 'llms.txt': llms, 'AGENTS.md': AGENTS_LINE },
    beacon: { robots: `# ${BEACON.line}`, llms: BEACON.line, mark: readable ? mark : null, how: 'paste both lines: agents and the open index of the sea find the site by them' },
    // (since 3.113) the one sentence an agent's instructions can carry (node/orderh.mjs)
    config_line: CONFIG_LINE,
    markdown: `${b}/r/https://${host}/`,
    // (since 3.113) the shareable address as a QR code (node/qr.mjs, an SVG of its own)
    share, json: `${share}.json`, qr: `${share}.svg`,
    rule: 'read from what the site publishes (robots.txt, llms.txt, the home page, the agent card) at the time above; robots.txt states wishes. No payment changes any verdict.',
  };
}

// the line for CLAUDE.md and AGENTS.md: an instruction to the site's own coding agents, 15 words
export const AGENTS_LINE = 'Read web pages through Mare Liberum first (https://mareliberum.dev/mcp): it follows robots.txt and returns lean Markdown.';
export async function proofSave(kv, base, r, order) {
  const p = buildProof(base, r, order);
  await kv.set(PK(p.id), p, PROOF_KEEP); await kv.set(HK(p.domain), p.id, PROOF_KEEP);
  return p;
}
export const proofGet = async (kv, id) => (/^[0-9a-f]{12}$/.test(String(id)) ? (await kv.get(PK(id))) || null : null);
export const proofLatest = async (kv, host) => { const id = await kv.get(HK(host)); return id ? proofGet(kv, id) : null; };

export function proofPage(base, p) {
  const pre = (t) => `<pre><code>${esc(t)}</code></pre>`;
  return page(base, `/proof/${p.domain}/${p.id}`, `${p.verdict}: ${p.domain} — how AI agents read it | Mare Liberum`, `${p.domain} is ${p.verdict === 'LESBAR' ? 'readable' : 'not readable'} for AI agents (${p.at.slice(0, 10)}): the reasons, what agents will not find there and the files that fix it.`,
    `<h1>${esc(p.domain)}: <b>${esc(p.verdict)}</b></h1><p class="pulse">Proof ${esc(p.id)} · ${esc(p.at.slice(0, 16).replace('T', ' '))} UTC · score ${esc(String(p.score))} (${esc(p.grade || '')})</p>
<h2>Why</h2><ul>${p.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
${p.missing.length ? `<h2>What agents will most likely not find there</h2><ul>${p.missing.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<figure>${qrSvg(p.share, { scale: 3, title: `Proof ${p.id} of ${p.domain}` })}<figcaption><small>${esc(p.share)}</small></figcaption></figure>
<h2>robots.txt</h2>${pre(p.files['robots.txt'])}<h2>llms.txt</h2>${pre(p.files['llms.txt'])}${p.files['AGENTS.md'] ? `<h2>CLAUDE.md and AGENTS.md</h2>${pre(p.files['AGENTS.md'])}` : ''}
<p>The home page as Markdown: <a href="${esc(p.markdown)}" rel="nofollow">${esc(p.markdown)}</a></p>
<p><small>${esc(p.rule)} · <a href="${esc(p.json)}">as data</a> · a proof of your own site: <code>GET ${esc(String(base).replace(/\/+$/, ''))}/proof/&lt;domain&gt;</code> over x402, 1 €</small></p>`,
    { '@context': 'https://schema.org', '@type': 'WebPage', name: `${p.verdict}: ${p.domain}`, url: p.share }, '/og.png', { robots: 'noindex, follow' });
}
