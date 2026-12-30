// Mare Liberum · the page a maker writes for programs (since 3.283). In December 2026 most makers publish every page of their documentation a second time as Markdown: whole tables, code as it is typed, nothing that
// only appears after a script has run, and a tenth of the size. "How many columns may a BigQuery table have" stood on a page of 740 kB and was not found in it; the same page as Markdown has 147 kB and says 10,000.
// The brain reads that one first and names the page a person can open. Where there is none, or it does not answer, the page itself is read as before.
//   twinOf(address)       → the address of the Markdown page, or null
//   plainOf(address)      → the address a person can open, for one of these
//   createTwins({ read }) → { read(address, options) }: the same form as the reader's
// Measured on 30 December 2026: 23 of 30 large documentations have one. A leaf: the reader is handed in, with its robots.txt, its pace and its guards.
const GOOGLE = /^(?:docs\.cloud\.google\.com|firebase\.google\.com|ai\.google\.dev|developers\.google\.com|developer\.android\.com)$/, DOT = new Set(['docs.stripe.com', 'platform.claude.com', 'code.claude.com', 'developers.openai.com', 'vercel.com', 'docs.docker.com', 'react.dev', 'supabase.com', 'nextjs.org', 'docs.slack.dev', 'docs.discord.com', 'www.mongodb.com', 'www.twilio.com', 'shopify.dev', 'docs.datadoghq.com', 'resend.com', 'core.telegram.org', 'neon.com', 'docs.x402.org', 'docs.cdp.coinbase.com', 'docs.base.org', 'docs.helius.dev', 'viem.sh', 'ui.shadcn.com', 'docs.taskmarket.dev']), INDEXED = new Set(['developers.cloudflare.com', 'docs.gitlab.com']);
// where a host keeps other things than documentation beside it, only this part of it
const PART = { 'vercel.com': /^\/docs(?:\/|$)/, 'supabase.com': /^\/docs(?:\/|$)/, 'nextjs.org': /^\/docs\//, 'neon.com': /^\/docs\//, 'www.mongodb.com': /^\/docs\//, 'www.twilio.com': /^\/docs\//, 'shopify.dev': /^\/docs\//, 'resend.com': /^\/docs\//, 'platform.claude.com': /^\/docs\//, 'code.claude.com': /^\/docs\//, 'react.dev': /^\/(?:reference|learn)\//, 'firebase.google.com': /^\/docs\//, 'docs.docker.com': /^\/(?!reference\/api\/)/ };
const ENDS = /\.(?:md|mdx|txt|json|xml|ya?ml|pdf|png|jpe?g|svg|zip|js|css)$/i;
export function twinOf(address) {
  let u; try { u = new URL(String(address)); } catch { return null; } if (u.protocol !== 'https:' || u.username || u.port || ENDS.test(u.pathname)) return null; let h = u.hostname, p = u.pathname.replace(/\/+$/, ''); if (/[<>"\s]/.test(p) || p.length > 300) return null;
  // Google Cloud moved its documentation to a host of its own; the old address leads there
  if (h === 'cloud.google.com') { if (!/^\/(?:[a-z-]+\/)*(?:docs|quotas|pricing|sdk|limits)(?:\/|$)/.test(p) || /^\/(?:blog|products|solutions|customers|pricing)/.test(p) || /\/pricing/.test(p)) return null; h = 'docs.cloud.google.com'; }
  if (!p || (PART[h] && !PART[h].test(`${p}/`))) return null; if (GOOGLE.test(h)) return u.search && !/^\?hl=/.test(u.search) ? null : `https://${h}${p}.md.txt`; if (u.search) return null;
  if (h === 'docs.aws.amazon.com') return /\.html$/.test(p) ? `https://${h}${p.replace(/\.html$/, '.md')}` : null; if (h === 'docs.github.com') return /^\/(?:en|de|fr|es|ja|ko|pt|ru|zh)\//.test(p) ? `https://${h}/api/article/body?pathname=${p.replace(/[^\w/@.~-]/g, encodeURIComponent)}` : null;
  if (INDEXED.has(h)) return `https://${h}${p.replace(/\/index\.html$/, '')}/index.md`; if (h === 'redis.io') return /^\/docs\//.test(p) ? `https://${h}${p}/index.html.md` : null; return DOT.has(h) ? `https://${h}${p.replace(/\.html?$/, '')}.md` : null;
}
export function plainOf(address) {
  if (!address) return address;
  let u; try { u = new URL(String(address)); } catch { return address; } const h = u.hostname, back = (p) => `https://${h}${p}`; if (GOOGLE.test(h) && /\.md\.txt$/.test(u.pathname)) return back(u.pathname.replace(/\.md\.txt$/, '')); if (h === 'docs.aws.amazon.com' && /\.md$/.test(u.pathname)) return back(u.pathname.replace(/\.md$/, '.html'));
  if (h === 'docs.github.com' && u.pathname === '/api/article/body') return back(u.searchParams.get('pathname') || '/en'); if (INDEXED.has(h) && /\/index\.md$/.test(u.pathname)) return back(u.pathname.replace(/index\.md$/, '')); if (h === 'redis.io' && /\/index\.html\.md$/.test(u.pathname)) return back(u.pathname.replace(/index\.html\.md$/, '')); return DOT.has(h) && /\.md$/.test(u.pathname) ? back(u.pathname.replace(/\.md$/, '')) : address;
}
const titleIn = (t) => /^---[\s\S]{0,1200}?^title:\s*["']?([^\n"']{2,200})/m.exec(t)?.[1]?.trim() || /^#{1,2}\s+([^\n]{2,200})/m.exec(t.slice(0, 4000))?.[1]?.replace(/[*`]/g, '').trim() || null;
export function createTwins({ read, now = Date.now, firstMs = 3500, least = 300, most = 3, restMs = 3600e3 } = {}) {
  const bad = new Map(), inTime = (p, ms) => new Promise((ok) => { const t = setTimeout(() => ok(null), ms); t.unref?.(); Promise.resolve(p).then((v) => { clearTimeout(t); ok(v); }, () => { clearTimeout(t); ok(null); }); }), st = { asked: 0, read: 0 };
  return {
    async read(u, ctx) {
      const t = twinOf(u); if (!t) return read(u, ctx); const h = new URL(t).hostname, b = bad.get(h); if (b && b.n >= most && now() - b.at < restMs) return read(u, ctx);
      st.asked++; const r = await inTime(read(t, ctx), firstMs), md = r?.markdown; if (md && !r.error && !r.blocked && md.length >= least && !/^\s*<(?:!doctype|html)/i.test(md)) { bad.delete(h); st.read++; return { ...r, url: u, final: plainOf(t), title: titleIn(md) || r.title, twin: t }; }
      bad.delete(h); bad.set(h, { n: (b && now() - b.at < restMs ? b.n : 0) + 1, at: now() }); if (bad.size > 200) bad.delete(bad.keys().next().value); return read(u, ctx);
    },
    stats: () => ({ ...st }),
  };
}
