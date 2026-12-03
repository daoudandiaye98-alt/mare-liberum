// Mare Liberum · success as the product (since 3.146, the order "Kasse ohne Wallet", block 4). Every path of a route answer says
// what is measured about it, and the list is ordered by what works and what it costs, not by what is popular:
//   walks       agents who walked it (a pathway's walks, a door's walks through /d/, the walks to its domain in 7 days)
//   worked      agents who said it worked; failed: who said it failed (worked_it / failed_it)
//   tests       the sea's own openings of a door (node/route.mjs doorStep): runs, opened, the median time in ms
//   p           the chance it works: (k + 1) / (n + 2) over the agents' reports, else over the sea's own tests, with n and the
//               basis named; no measurement, no p (null): a prior of 0.5 is used for the order only and said so
//   price_usd   what one call costs: 0 for a free door, the place's own x402 price read first-hand, else null (unknown)
//   tasks_7d    distinct tasks that led agents to its domain in 7 days (counted since 3.146)
//   competence  the task's field (authority, infrastructure, science, commerce: by its words) against the place's: a specialist
//               of the field stands before an outsider, an outsider before a general or social source
// value = score × (0.5 + p) × competence ÷ (1 + 10 × price_usd). Pure functions: no store, no network.

// (since 3.146.1) a place of no or another field counts 0.7 in a task of a field (an outsider: popularity alone does not lift it
// above a specialist; agents' reports do, through p), a general or social source 0.5
export const SUCCESS = Object.freeze({ prior: 0.5, costWeight: 10, specialist: 1.25, outsider: 0.7, generalist: 0.5, msKeep: 15 });

// the four fields of the order, by the words of a task and the names and addresses of a place (a heuristic, named as one)
export const FIELDS = Object.freeze({
  authority: { name: 'authority (Behörde)', task: ['tax', 'taxes', 'visa', 'permit', 'licence', 'license', 'passport', 'register', 'registry', 'registration', 'court', 'law', 'laws', 'legal', 'regulation', 'regulations', 'ministry', 'government', 'municipal', 'official', 'customs', 'vat', 'pension', 'benefits', 'gesetz', 'behörde', 'steuer', 'amt', 'antrag', 'handelsregister', 'impressum', 'gdpr', 'dsgvo', 'statute', 'patent', 'trademark', 'election', 'census'],
    place: ['gov', 'gouv', 'gob', 'bund.de', 'europa.eu', 'eur-lex', 'legislation', 'register', 'registry', 'handelsregister', 'patent', 'wipo', 'epo.org', 'uspto', 'irs', 'hmrc', 'elster', 'census', 'court', 'ministry', 'official', 'government', 'parliament', 'bundestag', 'regierung'] },
  infrastructure: { name: 'infrastructure', task: ['dns', 'server', 'servers', 'cloud', 'kubernetes', 'docker', 'ssl', 'tls', 'certificate', 'cdn', 'database', 'postgres', 'postgresql', 'mysql', 'redis', 'network', 'deploy', 'deployment', 'domain', 'domains', 'whois', 'uptime', 'outage', 'latency', 'bandwidth', 'linux', 'nginx', 'cve', 'vulnerability', 'ipv6', 'hosting', 'devops', 'terraform', 'github', 'npm', 'pypi'],
    place: ['dns', 'whois', 'rdap', 'cloudflare', 'aws', 'amazonaws', 'azure', 'gcp', 'googleapis', 'github', 'gitlab', 'npmjs', 'pypi', 'crates', 'docker', 'kubernetes', 'nvd.nist', 'cve', 'osv.dev', 'status', 'ssllabs', 'crt.sh', 'certificate', 'ripe', 'arin', 'iana', 'icann', 'hetzner', 'vercel', 'netlify', 'digitalocean', 'deps.dev', 'endoflife', 'registry'] },
  science: { name: 'science', task: ['paper', 'papers', 'study', 'studies', 'research', 'journal', 'doi', 'arxiv', 'preprint', 'gene', 'genes', 'protein', 'proteins', 'clinical', 'trial', 'trials', 'species', 'climate', 'dataset', 'datasets', 'chemistry', 'physics', 'biology', 'molecule', 'compound', 'citation', 'citations', 'pubmed', 'theorem', 'astronomy', 'earthquake', 'medicine', 'disease'],
    place: ['arxiv', 'pubmed', 'ncbi', 'nih.gov', 'crossref', 'doi.org', 'openalex', 'semanticscholar', 'europepmc', 'biorxiv', 'medrxiv', 'uniprot', 'ensembl', 'gbif', 'nasa', 'noaa', 'usgs', 'zenodo', 'datacite', 'clinicaltrials', 'pubchem', 'wikidata', 'orcid', 'inspire', 'science', 'scholar', 'journal'] },
  commerce: { name: 'commerce', task: ['buy', 'price', 'prices', 'cheapest', 'shop', 'store', 'order', 'product', 'products', 'deal', 'deals', 'discount', 'coupon', 'shipping', 'delivery', 'stock', 'retail', 'kaufen', 'preis', 'angebot', 'bestellen', 'checkout', 'merchant'],
    place: ['shop', 'store', 'shopify', 'amazon', 'ebay', 'etsy', 'walmart', 'idealo', 'geizhals', 'pricerunner', 'merchant', 'catalog', 'commerce', 'ucp', 'checkout', 'cart'] },
});
// sources that answer anything and know no field in depth: social sites, forums, general web search, the door for any question
export const GENERAL = Object.freeze(['reddit', 'twitter', 'x.com', 'facebook', 'instagram', 'tiktok', 'linkedin', 'mastodon', 'bluesky', 'bsky', 'threads', 'news.ycombinator', 'hacker news', 'quora', 'pinterest', 'youtube', 'duckduckgo', 'bing.com', 'google.com/search', 'wikipedia', 'the open web', 'any question', 'general']);

const low = (s) => String(s || '').toLowerCase();
const words = (s) => low(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9äöüß.]+/).filter(Boolean);
const r3 = (x) => Math.round(x * 1000) / 1000;
export const median = (l) => { const a = (l || []).map(Number).filter((x) => Number.isFinite(x) && x >= 0).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2); };

// the field of a task: the one whose words it uses most (two hits beat one); none when no field's word stands in it
export function taskField(q) {
  const w = words(q).map((x) => x.replace(/\.$/, '')), best = { id: null, hits: 0, words: [] };
  for (const [id, f] of Object.entries(FIELDS)) { const hit = [...new Set(w.filter((x) => f.task.includes(x)))]; if (hit.length > best.hits) Object.assign(best, { id, hits: hit.length, words: hit }); }
  return best.id ? { id: best.id, name: FIELDS[best.id].name, words: best.words } : null;
}
// the field of a place by its title, address and what it is for; general when it is a social or general source
export function placeField(c) {
  const t = low(`${c.title || ''} ${c.to || ''} ${c.host || ''} ${c.for || ''} ${c.source || ''}`);
  if (GENERAL.some((g) => t.includes(g))) return 'general';
  let best = null, hits = 0;
  for (const [id, f] of Object.entries(FIELDS)) { const n = f.place.filter((p) => t.includes(p)).length; if (n > hits) { best = id; hits = n; } }
  return best;
}
// specialist: the place's field is the task's; generalist: a general or social source for a task of a field; outsider: any other
// place for a task of a field; a task of no field: no factor
export function competenceOf(task, c) {
  if (!task) return { task_field: null, place_field: placeField(c), standing: 'no field', factor: 1 };
  const pf = placeField(c);
  if (pf === task.id) return { task_field: task.id, place_field: pf, standing: 'specialist', factor: SUCCESS.specialist };
  if (pf === 'general') return { task_field: task.id, place_field: pf, standing: 'generalist', factor: SUCCESS.generalist };
  return { task_field: task.id, place_field: pf, standing: 'outsider', factor: SUCCESS.outsider };
}

// what is measured about one path. c: { signals: { walks, worked, failed }, tests: { runs, opened, ms }, priceUsd, free, host7: { walks_7d, tasks_7d } }
export function successOf(c) {
  const s = c.signals || {}, walks = Number(s.walks) || 0, worked = Number(s.worked) || 0, failed = Number(s.failed) || 0, n = worked + failed;
  const t = c.tests || null, runs = Number(t?.runs) || 0, opened = Number(t?.opened) || 0;
  const basis = n > 0 ? 'agents' : runs > 0 ? 'tests' : 'none';
  const k = basis === 'agents' ? worked : opened, m = basis === 'agents' ? n : runs;
  const p = basis === 'none' ? null : r3((k + 1) / (m + 2));
  const price = c.free ? 0 : Number.isFinite(c.priceUsd) ? c.priceUsd : null;
  return {
    walks, worked, failed, n, p, basis, ...(t ? { tests: { runs, opened } } : {}),
    latency_ms_median: t ? median(t.ms) : null, price_usd: price, price_basis: c.free ? 'a free door' : price != null ? 'its own x402 price, read first-hand' : 'unknown',
    ...(c.host7 ? { domain_walks_7d: c.host7.walks_7d ?? 0, tasks_7d: c.host7.tasks_7d ?? null } : { tasks_7d: null }),
  };
}
// the order: what fits (score) × the chance it works × the competence ÷ what it costs; unmeasured counts as the prior
export const valueOf = (score, s, comp) => r3((Number(score) || 0) * (0.5 + (s.p ?? SUCCESS.prior)) * (comp?.factor || 1) / (1 + SUCCESS.costWeight * (s.price_usd || 0)));
export const RULE = `value = score × (0.5 + p) × competence ÷ (1 + ${SUCCESS.costWeight} × price per call in USD); p = (k + 1) / (n + 2) over what agents reported (worked of worked and failed), else over the sea's own openings of a door, else unmeasured (0.5 in the order only, p null in the answer); competence (in a task of a field: authority, infrastructure, science, commerce, by its words) ${SUCCESS.specialist} for a specialist of the field, ${SUCCESS.outsider} for a place of no or another field, ${SUCCESS.generalist} for a general or social source; 1 in a task of no field`;
