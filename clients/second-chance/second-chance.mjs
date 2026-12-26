#!/usr/bin/env node
// Second chance: your agent reads a page itself; only when that fails it asks Mare Liberum once. One file, no dependency, MIT.
//   node second-chance.mjs https://…                             compare your own way with the second one
//   node second-chance.mjs --own "curl -sL {url}" https://…      with your own reader in place of the plain one
//   node second-chance.mjs --set                                 the same 40 public pages for everybody
//   import { readOr, cut } from './second-chance.mjs'            the same inside your program
// What leaves this machine: the address of a public page your own way could not open, and why (403, empty …). Nothing else. An address with a login,
// a key or a session in it, or inside your network, never leaves. After 401, 402, 429 and 451 nothing is asked: those are answers, not failures.
// It does not read robots.txt for your own read: that is your reader's part. The sea follows it for its own.
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
export const VERSION = '1.0.0', SEA = process.env.MARE || 'https://mareliberum.dev', THIN = 600;
const UA = `second-chance/${VERSION}`;

// may this address be told to anybody?
export function sayable(address) {
  let u; try { u = new URL(address); } catch { return false; } const h = u.hostname.toLowerCase();
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !['80', '443'].includes(u.port))) return false;
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || /\.(?:local|localhost|internal|intranet|corp|lan|home|test|invalid|example|onion)$/.test(h)) return false;
  if (/(?:^|[?&;#_-])(?:access|auth|code|jwt|key|apikey|api_key|pass|password|pwd|secret|session|sessionid|sid|sig|signature|sso|ticket|token|otp|invite)=/i.test(u.search + u.hash)) return false;
  return !/(?:^|\/)(?:login|signin|sign-in|logout|reset|verify|checkout|account)(?:\/|$)/i.test(u.pathname) && !/[\w.+-]+@[\w-]+\.\w/.test(decodeSafe(u.pathname + u.search));
}
const decodeSafe = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }, ent = (s) => s.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w+));/gi, (m, x, d, n) => { try { return x ? String.fromCodePoint(parseInt(x, 16)) : d ? String.fromCodePoint(Number(d)) : ENT[n.toLowerCase()] ?? m; } catch { return m; } });
export const textOf = (html) => ent(String(html).replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/(?:p|div|li|h\d|tr|section|article)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

// the plain way: one GET. { status, text, wait }
export async function plain(url, { ms = 15_000, agent = UA } = {}) {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': agent, accept: 'text/html,text/plain;q=0.9,*/*;q=0.5' } }), body = (await r.text()).slice(0, 5_000_000);
    return { status: r.status, text: r.ok ? (/^\s*</.test(body) ? textOf(body) : body) : '', wait: r.headers.get('retry-after') }; }
  catch (e) { return { status: 0, text: '', why: /timeout|abort/i.test(`${e?.name} ${e?.message}`) ? 'timeout' : 'network' }; }
}
// why a read counts as failed, or null. A short page can be a whole one: it is empty when next to nothing is there or when it is the door itself speaking
const DOOR = /java ?script|checking (?:if|your)|verify (?:that )?you|are you (?:a )?(?:human|robot)|captcha|access denied|just a moment|please wait|enable cookies|unusual traffic|blocked/i;
export const opened = (t) => { const s = String(t || '').trim(); return s.length >= THIN || (s.length >= 120 && !DOOR.test(s)); };
export const failedWhy = (r) => (r.status >= 400 ? String(r.status) : r.why || (r.status === 0 ? 'network' : opened(r.text) ? null : 'empty'));

// the second one: asked once, never an error of yours
export async function second(url, after, { sea = SEA, operator = '', ms = 25_000 } = {}) {
  if (!sayable(url) || ['401', '402', '429', '451'].includes(String(after))) return { by: 'closed', text: '', kept: true };
  try {
    const r = await fetch(`${sea}/read?url=${encodeURIComponent(url)}&after=${encodeURIComponent(after)}${operator ? `&op=${encodeURIComponent(operator)}` : ''}`, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': UA, accept: 'text/markdown' } }), t = await r.text(), by = r.headers.get('x-mare-chance') || 'closed';
    if (r.status === 402) return { by: 'closed', text: '', why: 'the free pages of today are used' };
    if (r.ok && (by === 'page' || by === 'official')) return { by, text: t.replace(/^[\s\S]*?Markdown Content:\n/, '').replace(/\n+---\nCite the URL Source[\s\S]*$/, '').trim() };
    const line = (n) => new RegExp(`^${n}: (.+)$`, 'm').exec(t)?.[1]; return { by: by === 'way' ? 'way' : 'closed', text: '', why: line('Why') || line('Error'), way: by === 'way' ? line('Next') : undefined };
  } catch { return { by: 'closed', text: '', why: 'the second way did not answer' }; }
}
// the passages that fit the question, chosen here on your machine (BM25 over pieces of about 900 characters)
export function cut(text, ask, max = 6000) {
  const t = String(text || ''); if (!ask || t.length <= max) return t.slice(0, max); const W = (s) => String(s).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [], parts = []; let cur = '';
  for (const p of t.split(/\n+/)) for (const s of p.length > 900 ? p.match(/[\s\S]{1,900}(?:\s|$)|[\s\S]{1,900}/g) : [p]) { if (cur && cur.length + s.length > 900) { parts.push(cur); cur = ''; } cur += `${cur ? '\n' : ''}${s}`; } if (cur) parts.push(cur);
  const docs = parts.map(W), avg = docs.reduce((a, d) => a + d.length, 0) / docs.length || 1, q = [...new Set(W(ask))], idf = Object.fromEntries(q.map((w) => { const n = docs.filter((d) => d.includes(w)).length; return [w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))]; }));
  const score = docs.map((d) => q.reduce((a, w) => { const f = d.filter((x) => x === w).length; return a + (f ? (idf[w] * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.length) / avg)) : 0); }, 0)), take = new Set(); let used = 0;
  for (const i of score.map((_, i) => i).sort((a, b) => score[b] - score[a] || a - b)) { if (used + parts[i].length + 2 > max) continue; take.add(i); used += parts[i].length + 2; }
  return parts.filter((_, i) => take.has(i)).join('\n\n');
}
// one page: your way first, the second only when it failed. own: (url) => text, or { status, text }
export async function readOr(url, { own = plain, ask = '', max = 0, operator = '', sea = SEA } = {}) {
  let a; try { a = await own(url); } catch (e) { a = { status: Number(e?.status || e?.response?.status) || 0, text: '' }; } if (typeof a === 'string') a = { status: 200, text: a }; a = { status: 200, ...a, text: String(a?.text || '') };
  const why = failedWhy(a), fit = (t) => (ask || max ? cut(t, ask, max || 6000) : t); if (!why) return { by: 'own', text: fit(a.text), status: a.status };
  if (why === '429') return { by: 'closed', text: '', status: 429, after: why, why: `the site asks you to wait${a.wait ? ` (${a.wait})` : ''}` };
  const b = await second(url, why, { sea, operator }); return { ...b, text: fit(b.text || a.text), status: a.status, after: why };
}

// ------------------------------------------------------------------ the comparison
const SAYS = { own: 'your own way opened it', page: 'the sea read it', official: "the publisher's official interface", way: 'an official address, named', closed: 'stayed closed' };
export async function compare(urls, o = {}) { const rows = []; for (const u of urls) { const r = await readOr(u, o); rows.push({ url: u, own: r.by === 'own' ? 'opened' : `failed (${r.after})`, second: r.by === 'own' ? '-' : SAYS[r.by], by: r.by, words: (r.text.match(/\S+/g) || []).length, way: r.way }); o.each?.(rows.at(-1)); } return rows; }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), at = args.indexOf('--own'), cmd = at >= 0 ? args.splice(at, 2)[1] : null, urls = args.filter((a) => !a.startsWith('--')), json = args.includes('--json');
  if (args.includes('--set')) { try { urls.push(...(await (await fetch(`${SEA}/second-chance/set.json`, { headers: { 'user-agent': UA } })).json()).pages); } catch { console.error('the public set did not answer'); process.exit(2); } }
  if (!urls.length) { console.error('usage: node second-chance.mjs [--own "curl -sL {url}"] [--set] [--json] https://…'); process.exit(2); }
  // your own reader as a command: what it prints is the page. The address is handed over as one argument, never through a shell
  const own = cmd ? async (u) => { const p = cmd.split(/\s+/).filter(Boolean).map((x) => x.replaceAll('{url}', u)), r = spawnSync(p[0], p.slice(1), { encoding: 'utf8', timeout: 60_000, maxBuffer: 20_000_000 }), t = r.stdout || ''; return { status: r.status === 0 ? 200 : 0, text: /^\s*</.test(t) ? textOf(t) : t }; } : plain;
  const rows = await compare(urls, { own, each: json ? null : (r) => console.log(`${r.by === 'own' ? '=' : r.by === 'closed' ? '-' : '+'} ${r.url.slice(0, 90)}\n    your way: ${r.own}${r.by === 'own' ? '' : ` · second: ${r.second}${r.words && r.by !== 'closed' && r.by !== 'way' ? `, ${r.words} words` : ''}${r.way ? `: ${r.way}` : ''}`}`) }), n = (k) => rows.filter((r) => r.by === k).length, more = n('page') + n('official') + n('way'), missed = rows.length - n('own');
  if (json) console.log(JSON.stringify({ pages: rows.length, own_way: n('own'), more_by_second_chance: more, closed: n('closed'), rows }, null, 1));
  else console.log(`\n${n('own')} of ${rows.length} opened your own way. ${missed ? (more ? `Of the other ${missed}, the second chance opened ${more}. Put it in: ${SEA}/second-chance` : `The other ${missed} stayed closed here too: for these pages this is no use to you.`) : 'You do not need a second chance for these pages.'}`);
}
