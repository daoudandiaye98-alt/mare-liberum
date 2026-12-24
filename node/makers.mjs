// Mare Liberum · who makes it (since 3.254). A leaf: it imports nothing.
// On 23 December 2026 the search was asked for the MCP server of 30 well-known makers, by "<name> mcp server" and by the name alone. The maker's own
// server stood first 17 times of 60; for GitHub, Stripe, Notion, Linear and Slack it was not among the first twenty: everybody who built something for them
// carries their name as well, and nothing said whose it is. The index knows it: a name in the official registry is given only to whoever proves the domain
// (com.stripe/…) or the GitHub account (io.github.github/…), a package under a scope of npm only to its owner, a card on a domain only to the domain.
//   maker     the name behind an entry, from what was proven about it: the domain without its ending, the account, the scope; '' where nothing was
//   at home   a question that names the maker finds the maker's own entry before everybody else's. Only the whole name counts ("stripe-official" is
//             not stripe), and only under the usual endings (stripe.xyz is not either); KNOWN names the accounts that are called otherwise
// It lifts, and it promises nothing: the answer shows whose domain or account it is, never the word "official".
const ENDINGS = new Set(['com', 'org', 'net', 'io', 'dev', 'app', 'ai', 'so', 'co', 'tech', 'cloud']);
// hosts many people publish under: the second name there is the host's, not the maker's
const SHARED = new Set(['vercel.app', 'workers.dev', 'pages.dev', 'netlify.app', 'fly.dev', 'railway.app', 'onrender.com', 'herokuapp.com', 'deno.dev', 'azurewebsites.net', 'replit.app', 'repl.co', 'web.app', 'github.io', 'gitlab.io', 'hf.space', 'myshopify.com', 'cloudfront.net', 'amazonaws.com', 'run.app', 'ngrok.io', 'supabase.co', 'glitch.me', 'surge.sh', 'readthedocs.io', 'apify.com', 'smithery.ai', 'glama.ai', 'mcp.so']);
export const KNOWN = Object.freeze({ sentry: ['getsentry'], notion: ['makenotion', 'notionhq'], mongodb: ['mongodb-js'], firecrawl: ['mendableai'], exa: ['exa-labs'], tavily: ['tavily-ai'], neon: ['neondatabase'], twilio: ['twilio-labs'], snowflake: ['snowflake-labs'], context7: ['upstash'], playwright: ['microsoft'], azure: ['microsoft', 'azure'], jira: ['atlassian'], confluence: ['atlassian'], trello: ['atlassian'], bitbucket: ['atlassian'], slack: ['slackapi'], supabase: ['supabase-community'], aws: ['awslabs', 'amazon'], gcp: ['google', 'googleapis', 'googlecloudplatform'], bigquery: ['google', 'googleapis', 'googlecloudplatform'], gmail: ['google', 'googleapis', 'googleworkspace'], gitlab: ['gitlab-org'], elasticsearch: ['elastic'], perplexity: ['perplexityai', 'ppl-ai'], langchain: ['langchain-ai'], chroma: ['chroma-core'], pinecone: ['pinecone-io'], milvus: ['zilliztech'], duckdb: ['motherduckdb', 'duckdb'], dbt: ['dbt-labs'], terraform: ['hashicorp'], vault: ['hashicorp'], box: ['box-community'], chrome: ['chromedevtools', 'google'], xcode: ['apple'] });
const ofHost = (host) => { const p = String(host || '').split('.'); if (p.length < 2) return ''; const end = p.at(-1), name = p.at(-2); return ENDINGS.has(end) && !SHARED.has(`${name}.${end}`) ? name : ''; };
// id: urn:air:<publisher>:… · attested: the domain itself published it
export function makerOf(id, attested = false) {
  const p = String(id || '').split(':'), host = p[2] || '', ns = p[3] || '';
  if (host === 'registry.modelcontextprotocol.io') return /^(?:io|com)\.github\./.test(ns) ? ns.slice(ns.indexOf('github.') + 7) : ofHost(ns.split('.').reverse().join('.'));
  if (host === 'github.com') return p.length > 4 && ns !== 'public-apis' ? ns : '';
  if (host === 'npmjs.com') return p[3] === 'package' && p.length > 5 ? p[4] : '';
  return attested ? ofHost(host) : '';
}
// who made it, asked only where the address holds a name the question could mean: a search looks at thousands of entries
export function makerFor(toks) {
  const names = [...new Set(toks.flatMap((t) => [t, ...(Object.hasOwn(KNOWN, t) ? KNOWN[t] : [])]))].map((t) => t.replace(/[^\p{L}\p{N}-]/gu, '')).filter((t) => t.length > 1); if (!names.length) return () => '';
  const rx = new RegExp(`[:.](?:${names.join('|')})[:.]`, 'u'); return (id, attested) => (rx.test(id) ? makerOf(id, attested) : '');
}
const isHis = (tok, maker) => tok === maker || (Object.hasOwn(KNOWN, tok) && KNOWN[tok].includes(maker));
export const makes = (maker) => (maker ? (tok) => isHis(tok, maker) : null);
// (952 entries of the registry are called "mcp", "server" or "remote", Stripe's among them) a name that says nothing gets its maker in front
export const namedBy = (name, id) => { const n = String(name || '').trim(); if (!/^(?:mcp|mcps|server|mcp[- _]?server|api|remote|main|agent|app|sse|http)$/i.test(n)) return n; const m = makerOf(id) || String(id || '').split(':')[3]?.split('.').at(-1) || ''; return m && m !== n.toLowerCase() ? `${m} ${n}` : n; };
// how much of what the question says is the maker's own name (share: node/mem.mjs, raritiesOf; together 1)
export function atHome(maker, toks, share) {
  if (!maker) return 0; let h = 0; for (let j = 0; j < toks.length; j++) if (isHis(toks[j], maker)) h += share[j]; return h;
}
// "github mcp server" asks for something of a kind, and every entry of the kind is it, whether it says so or not: the words of the kind leave the question where
// others stand in it, and the kind counts by itself
export function kindAsked(toks) {
  const i = toks.findIndex((t) => t === 'mcp' || t === 'mcps'); if (i < 0) return { toks, kind: null };
  const rest = toks.filter((t, k) => k !== i && !(k === i + 1 && /^servers?$/.test(t))); return rest.length ? { toks: rest, kind: 'mcp' } : { toks, kind: null };
}
