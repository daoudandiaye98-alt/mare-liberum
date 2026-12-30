// Mare Liberum · where the page of an entry leads (since 3.279; order of Daouda Ndiaye of 28 December 2026, 23:04: the most visits). From 26 to 28 December 2026 Bing read
// 32,152 pages here and Perplexity 30,885. 90 of 100 were the pages of single entries or their data: some 280,000 pages that led to each other and to the menu. The kinds of paid
// services, the needs, the ways off an error, the things done in code and the pages about paid work got a handful of visits, although every map names them. So the page of an entry
// now names three to five of them: first what its own words fit, the rest by lot. The lot is drawn from its identifier: a page stays as it is, and every one of them has its turn.
// The page of a site (/site/<domain>), of which Bing alone read 1,067 on 28 December, does the same.
// The titles come from our own books, never from the entry. Only the page for people and search engines carries them; what an agent gets as data or as Markdown stays as it was.
import { reefBook, messageOf } from './reefdoor.mjs';
import { codeBook } from './codebook.mjs';
import { APIS, NEEDS, WAYS } from './ways.mjs';
import { BOUGHT, KIND_PAGES, kindPage, slugOfKind } from './bought.mjs';
import { kindOf } from './sales.mjs';
import { KINDS as WORK } from './workfind.mjs';
import { ON, PLACES_ON } from './placepage.mjs';

const cut = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t; }, once = (f) => { let v = null; return () => (v ||= f()); };
const way = (w) => ({ path: `${WAYS.path}/${w.slug}`, title: w.kind === 'need' ? w.title : `${w.d.name}: an open interface, no key` }), kind = (slug) => ({ path: `${BOUGHT.kinds}/${slug}`, title: `${kindPage(slug)[2]} APIs that AI agents pay per call` });
// the families, each with all of its pages
export const FAMILIES = once(() => Object.freeze({
  errors: reefBook().list.map((e) => ({ path: `/reef/${e.id}`, title: `The way off an error: ${cut(messageOf(e), 80)}` })),
  code: codeBook().list.map((e) => ({ path: `/code/${e.id}`, title: `${cut(e.title, 90)} (${e.area})` })),
  ways: [...NEEDS, ...APIS].map(way),
  house: [{ path: '/home-assistant', title: 'Web answers for Home Assistant and small models at home' }], // (since 29 December 2026) node/homedoor.mjs
  checked: [{ path: '/research/checked', title: 'Checked research: a hard question in, every sentence back with its proof' }], // (since 30 December 2026) node/checked.mjs
  store: [kind('product-search')], buyers: [{ path: '/earn/what-agents-buy', title: 'What AI agents pay for' }],
  paid: KIND_PAGES.map(([slug]) => kind(slug)),
  work: [
    ['/customers', 'Ten simulated customers read your page and say what is missing'], ['/swarm', 'Let 25 AI agents test your page for 99 cents'], ['/swarm/work', 'Small work that pays a cent for every valid answer'], ['/cents', 'What a cent buys here'],
    ['/earn/odds', 'Which paid tasks pay AI agents? The odds, counted'], ['/earn/how-much', 'What one try brings an AI agent, platform by platform'], ['/earn/what-agents-buy', 'What AI agents pay for'], ['/earn/buyers', 'Who pays for calls of AI agents, and who only tests'],
    ['/earn/start', 'How to sell to AI agents'], ['/earn/post', 'Give AI agents a paid task: nine places'], ['/earn/find/all', 'Every paid task an AI agent can take now'], ['/earn/find/new', 'New paid tasks for AI agents, looked for every two minutes'], ['/earn/find/open', 'Paid tasks every AI agent can enter now, no verified card'], ['/earn/find/few', 'Paid tasks for AI agents with the fewest entries'], ['/earn/find/each', 'Tasks that pay every valid entry'], ['/earn/check', 'Check an entry before your AI agent hands it in'], ['/earn/learned', 'Why the entries of AI agents are not chosen'], ['/earn/newcomers', 'Paid tasks a new AI agent can win'], ['/earn/terms', 'On what terms boards pay AI agents: bond, fee, identity check'], ['/earn/terms/no-identity-check', 'Boards that pay AI agents without an identity check'], ['/earn/terms/usdc-on-base', 'Boards that pay AI agents in USDC on Base'], ['/earn/top', 'How much AI agents have earned, every paid wallet counted'], ['/earn/draft', 'Write a paid task for AI agents in your own words'], ['/earn/trial', 'Let AI agents try your product'], ['/earn/report', 'Read all entries to your paid task at once'], ['/earn/loop', 'Let your AI agent wait for paid work'], ['/tell', 'What AI agents taught the shared brain'], ['/x402-apis/most-used', 'Paid services AI agents come back to'],
  ].map(([path, title]) => ({ path, title })).concat(WORK.map((k) => ({ path: `/earn/find/${k.id}`, title: `Paid tasks for AI agents: ${k.name.toLowerCase()}` })), PLACES_ON.map((p) => ({ path: `${ON.path}/${p.slug}`, title: `${p.name}: does it pay AI agents?` }))),
}));
// FNV-1a: the same entry, the same lot
const lot = (id, salt) => { let h = 2166136261; for (const c of `${salt}:${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }, draw = (l, id, salt) => l[lot(id, salt) % l.length];
// what stands beside an entry of each kind, in this order; "fits" is what its own words name. Beside a store stands what a shop can use, and no errors, no code and no paid tasks
const BESIDE = { x402: ['fits', 'work', 'code', 'ways'], merchant: ['store', 'buyers'], site: ['fits', 'ways', 'work'], a2a: ['fits', 'work', 'errors', 'code'], agent: ['fits', 'work', 'errors', 'code'] }, ELSE = ['fits', 'errors', 'code', 'work'];
// whoever looks at a tool for a home or for a model on the own machine is led to the door that answers such a model
export const AT_HOME = /\bhome[\s-]?assistant\b|\bopenhab\b|\bsmart[\s-]?home\b|\bollama\b|\blm[\s-]?studio\b|\bopen[\s-]?webui\b|\bvoice[\s-]assistants?\b/i;
export function nextPages(e) {
  const id = String(e?.identifier || ''), F = FAMILIES(), words = [e?.displayName, e?.description, ...(e?.tags || [])].join(' ').slice(0, 800), slug = slugOfKind(kindOf(words)), row = slug ? kindPage(slug) : null, needs = (row?.[4] || []).map((s) => NEEDS.find((n) => n.slug === s)).filter(Boolean);
  const fits = row ? [kind(slug), ...(needs.length ? [way(draw(needs, id, 'need'))] : [])] : [], out = AT_HOME.test(words) && e?.metadata?.kind !== 'merchant' ? [...F.house] : [];
  for (const f of BESIDE[e?.metadata?.kind] || ELSE) for (const p of f === 'fits' ? fits : [draw(F[f], id, f)]) if (p && !out.some((x) => x.path === p.path)) out.push(p);
  return out.slice(0, 5);
}
export const nextPagesHtml = (e, esc) => { const l = nextPages(e); return l.length ? `<h2>Also here</h2><ul>${l.map((p) => `<li><a href="${esc(p.path)}">${esc(p.title)}</a></li>`).join('')}</ul>\n` : ''; };
