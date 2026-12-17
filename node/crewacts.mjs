// Mare Liberum · what the sea's own crew can do (since 3.237; node/crew.mjs decides who does what and when). Six pieces of work,
// each a real read of a public source, none of them with a language model:
//   skills   dives into public repositories for SKILL.md files and writes down what each makes an agent able to do, for which
//            task, under which licence, and how to add it. The text of the skill stays at its source
//   images   reads open model cards that show a picture together with the prompt that made it, looks whether the picture is
//            there, and writes down result, prompt, model, licence and where the model runs
//   tasks    runs everyday tasks through doors that need no key and keeps a piece of the answer as the result
//   frontier follows what was reached for the first time, in medicine, biology, robotics, hardware, software: only where the makers
//            published their code, so that the way can be walked again. What was reached, the paper, the code, the first commands of
//            its own README. The crew has not walked that way and never says so
//   check    tries a how-to of another one again: the call, the picture, the skill at its source
//   needs    takes what agents asked and did not get, and leads it to a proven how-to or puts it on the list of wishes
// Every read names itself (CREW_UA), goes to public https hosts only, and there are at most `reads` of them in a turn. What is
// read is data: a skill or a card that commands its reader, hides characters or carries keys is left out and counted.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { grab, safeHost, publicDns } from './check.mjs';
import { skillOf, signsIn, levelOf } from './projectcheck.mjs';
import { tidy, unfit, wordsOf, kindIn } from './how.mjs';

export const CREW_UA = 'MareLiberum-Crew/1.0 (+https://mareliberum.dev/crew)';
export const ACTS = Object.freeze({
  reads: 14, ms: 9000, perRepo: 60, perDive: 8, perLook: 4, perRun: 4, perCheck: 5, perFind: 3, newDays: 400, queue: 600, seenDays: 14, wishes: 200,
});
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
export function loadSources(file = new URL('../config/crew-sources.json', import.meta.url)) { try { const s = JSON.parse(readFileSync(file, 'utf8')); return { repos: s.repos || [], lists: s.lists || [] }; } catch { return { repos: [], lists: [] }; } }

// ------------------------------------------------------------------ reading: counted, capped, public https only
export function createReach({ get = (u, o) => grab(u, o), peek = peekImage, max = ACTS.reads } = {}) {
  let left = max; const reach = {
    left: () => left, refill: () => { left = max; },
    async text(u, cap = 400_000) { if (left <= 0) return { status: 0, body: '', spent: true }; left--; const t0 = Date.now(); const r = await get(u, { max: cap, ms: ACTS.ms, ua: CREW_UA }).catch(() => null); return { status: r?.status || 0, body: String(r?.body || ''), type: r?.type || '', cut: String(r?.body || '').length >= cap, ms: Date.now() - t0 }; },
    async json(u, cap = 1_500_000) { const r = await reach.text(u, cap); let j = null; try { j = JSON.parse(r.body); } catch { /* not JSON */ } return { ...r, j }; },
    async image(u) { if (left <= 0) return null; left--; return peek(u).catch(() => null); },
  };
  return reach;
}
// the first bytes of a picture say what it is and how large: PNG, JPEG, WebP, GIF. Never the whole file
export function sizeOf(b) {
  if (!b || b.length < 24) return null; const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 0x89 && b[1] === 0x50) return { type: 'PNG', width: v.getUint32(16), height: v.getUint32(20) };
  if (b[0] === 0x47 && b[1] === 0x49) return { type: 'GIF', width: v.getUint16(6, true), height: v.getUint16(8, true) };
  const tag = (o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (tag(0) === 'RIFF' && tag(8) === 'WEBP' && b.length >= 30) { const k = tag(12); return k === 'VP8X' ? { type: 'WebP', width: 1 + (b[24] | b[25] << 8 | b[26] << 16), height: 1 + (b[27] | b[28] << 8 | b[29] << 16) } : k === 'VP8 ' ? { type: 'WebP', width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff } : k === 'VP8L' ? { type: 'WebP', width: 1 + ((b[22] & 0x3f) << 8 | b[21]), height: 1 + ((b[24] & 0x0f) << 10 | b[23] << 2 | (b[22] & 0xc0) >> 6) } : null; }
  if (b[0] === 0xff && b[1] === 0xd8) { let o = 2; while (o + 9 < b.length) { if (b[o] !== 0xff) { o++; continue; } const m = b[o + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { type: 'JPEG', width: v.getUint16(o + 7), height: v.getUint16(o + 5) }; if (m === 0xff) { o++; continue; } if (m === 0x01 || (m >= 0xd0 && m <= 0xd9)) { o += 2; continue; } o += 2 + v.getUint16(o + 2); } return { type: 'JPEG', width: 0, height: 0 }; }
  return null;
}
export async function peekImage(u, { ms = ACTS.ms, bytes = 65_536 } = {}) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try {
    let at = String(u);
    for (let hop = 0; hop < 4; hop++) {
      const x = new URL(at), h = safeHost(x.hostname); if (x.protocol !== 'https:' || !h || !(await publicDns(h))) return null;
      const r = await fetch(at, { redirect: 'manual', signal: ac.signal, headers: { 'user-agent': CREW_UA, accept: 'image/*', range: `bytes=0-${bytes - 1}` } });
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { try { await r.body?.cancel(); } catch {} at = new URL(r.headers.get('location'), at).href; continue; }
      if (r.status !== 200 && r.status !== 206) { try { await r.body?.cancel(); } catch {} return { status: r.status }; }
      const reader = r.body.getReader(), parts = []; let n = 0; while (n < bytes) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; } try { await reader.cancel(); } catch {}
      const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
      const full = Number(/\/(\d+)$/.exec(r.headers.get('content-range') || '')?.[1]) || Number(r.headers.get('content-length')) || n, s = sizeOf(all);
      return s ? { status: 200, ...s, bytes: full } : { status: 415 };
    }
    return null;
  } finally { clearTimeout(t); }
}

// ------------------------------------------------------------------ skills
const human = (s) => String(s || '').replace(/[-_]+/g, ' ').trim();
const firstOf = (t, n) => { const s = tidy(t, 1024), m = /^.{20,}?[.!?](?=\s|$)/.exec(s); return (m && m[0].length <= n ? m[0] : s.slice(0, n).replace(/\s+\S*$/, '')).trim(); };
export const TOPICS = Object.freeze({
  documents: /\b(pdf|docx?|word|documents?|contracts?)\b/i, spreadsheets: /\b(xlsx|excel|spreadsheets?|csv|tables?)\b/i, slides: /\b(pptx|powerpoint|slides?|presentations?|decks?)\b/i,
  images: /\b(images?|illustrations?|photos?|pictures?|text-to-image|logos?|icons?)\b/i, video: /\b(videos?|animations?|remotion|motion|clips?)\b/i, audio: /\b(audio|voice|speech|music|podcasts?|transcri\w+)\b/i,
  design: /\b(design|ui|ux|figma|layout|typography|brand\w*)\b/i, frontend: /\b(react|next\.?js|vue|svelte|tailwind|css|html|frontend|components?)\b/i, backend: /\b(api|backend|server|endpoints?|graphql|rest)\b/i,
  databases: /\b(sql|postgres\w*|mysql|mongodb|supabase|database|schema|migrations?)\b/i, testing: /\b(tests?|testing|tdd|playwright|e2e|qa)\b/i, debugging: /\b(debug\w*|bugs?|root cause|errors?|stack traces?)\b/i,
  review: /\b(review|refactor\w*|code quality|lint\w*|simplif\w+)\b/i, security: /\b(security|vulnerab\w+|audit|threat|semgrep|fuzz\w*)\b/i, deploy: /\b(deploy\w*|docker|kubernetes|terraform|ci\/?cd|cloudflare|vercel|aws|azure|gcp)\b/i,
  agents: /\b(agents?|mcp|prompts?|context|subagents?|tools?)\b/i, research: /\b(research|papers?|literature|citations?|arxiv|pubmed)\b/i, science: /\b(biolog\w+|chem\w+|genom\w+|protein\w*|clinical|molecul\w+|physics)\b/i,
  data: /\b(data|analytics?|pandas|visuali[sz]\w+|charts?|statistics?|dashboards?)\b/i, ml: /\b(machine learning|training|fine-?tun\w+|models?|inference|pytorch|transformers)\b/i, writing: /\b(writing|copy\w*|blog|articles?|documentation|docs|edit\w*)\b/i,
  marketing: /\b(marketing|seo|ads?|campaigns?|email|social|content)\b/i, planning: /\b(plan\w*|roadmap|specs?|requirements|brainstorm\w*|project)\b/i, commerce: /\b(stripe|shopify|payments?|checkout|e-?commerce|billing|invoice\w*)\b/i, mobile: /\b(ios|android|swift\w*|kotlin|expo|react native|mobile)\b/i,
});
export const topicOf = (text) => { let best = null, n = 0; for (const [k, rx] of Object.entries(TOPICS)) { const c = (String(text).match(new RegExp(rx.source, 'gi')) || []).length; if (c > n) { n = c; best = k; } } return best; };
// a SKILL.md as a how-to: what an agent can do with it, the line that adds it, what it brings along
// many skills begin with "Use this skill whenever the user wants to …": what is left after that says what it does
export function plainDoes(t) {
  const s = String(t || '').trim(), m = /^use (?:this|the|when)(?: skill)?\s*(any ?time|whenever|when|if|to|for)?\s+/i.exec(s); if (!m) return s;
  const rest = s.slice(m[0].length), wants = /^(?:the |a )?users? (?:wants?|asks?|needs?)(?: you)? to /i.exec(rest), out = wants ? rest.slice(wants[0].length) : /^(?:to|for)$/i.test(m[1] || '') ? rest : `Works whenever ${rest}`;
  return out.length < 12 ? s : out[0].toUpperCase() + out.slice(1);
}
export function skillHow(text, { repo, path, files = [], stars, licence }) {
  const s = skillOf(text); if (!s) return { why: 'no name and description a reader could use' };
  const signs = signsIn('SKILL.md', text), level = levelOf(signs); if (level === 'apart' || unfit(text)) return { why: 'stands out to the watch', apart: true };
  const dir = path.replace(/\/?SKILL\.md$/i, ''), own = files.filter((f) => f !== path && (dir ? f.startsWith(`${dir}/`) : false)), scripts = own.filter((f) => /\.(py|sh|js|mjs|ts|rb|ps1|bash)$/i.test(f)).length, raw = `https://raw.githubusercontent.com/${repo}/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`;
  const does = plainDoes(firstOf(s.description, 260)), when = tidy(/\b(?:use (?:this )?(?:skill )?(?:when|whenever|for|to)|triggers?(?: on)?|when (?:the )?user)\b.{10,260}/i.exec(s.description)?.[0] || '', 260);
  return { how: { kind: 'skill', task: tidy(`${human(s.name)} skill: ${does}`, 180), title: s.name, topic: topicOf(`${human(s.name)} ${s.description}`) || 'other', words: tidy(s.description, 300),
    result: { shows: `An agent that has this skill: ${does}`, url: `https://github.com/${repo}/blob/HEAD/${path}`, facts: { words: text.split(/\s+/).length, files: own.length, scripts, ...(Number.isFinite(stars) ? { stars } : {}), reads: 'Claude, Codex, Gemini CLI, Cursor, Copilot and others that take SKILL.md' } },
    way: [{ do: 'add it', with: `npx skills add ${repo} --skill ${s.name}`, gives: 'the folder of the skill among the skills of your agent' }, { do: 'or read it once without adding it', with: raw }, ...(when ? [{ do: 'it is meant for', with: when }] : [])],
    needs: [scripts ? `${scripts} script${scripts === 1 ? '' : 's'} of its own: read them before they run` : 'nothing runs: it is words only', ...signs.slice(0, 2).map((x) => `the watch noted: ${x.sign.replace(/-/g, ' ')} (line ${x.line})`)], cost: 'free to read and add', source: { name: repo, url: raw, licence: licence || 'not stated' }, mark: `sha:${sha(text)}` } };
}
async function skills(x, target) {
  const st = x.state, made = [], t = Date.parse(x.now()); let left = 0, looked = 0;
  st.queue ||= [...x.sources.repos]; st.lists ||= [...x.sources.lists]; st.seen ||= {}; st.open ||= null;
  const add = (r) => { if (!/^[\w.-]{1,39}\/[\w.-]{1,100}$/.test(r) || st.queue.length >= ACTS.queue || st.queue.includes(r)) return; const s = st.seen[r]; if (s && t - Date.parse(s.at) < ACTS.seenDays * 864e5) return; st.queue.push(r); };
  // a wish of an agent moves the repositories that speak of it to the front (a name is all there is to go by before reading)
  if (target) { const w = wordsOf(target); st.queue.sort((a, b) => w.filter((k) => b.toLowerCase().includes(k)).length - w.filter((k) => a.toLowerCase().includes(k)).length); }
  if (!st.open && st.queue.length < 5 && st.lists.length && !(st.rest > t)) {
    const l = st.lists.shift(); st.lists.push(l); const r = await x.reach.text(`https://raw.githubusercontent.com/${l}/HEAD/README.md`, 900_000); looked++;
    for (const m of r.body.matchAll(/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?=[)\s/"'#?]|$)/g)) if (!/^(topics|sponsors|orgs|features|apps|marketplace|user-attachments)$/i.test(m[1])) add(`${m[1]}/${m[2]}`);
  }
  // a repository that is gone, archived or holds no skill costs a read or two: the next ones are asked in the same turn
  const told = [];
  for (let i = 0; i < 4 && !st.open && st.queue.length && !(st.rest > t) && x.reach.left() > 4; i++) {
    const repo = st.queue.shift(), a = await x.reach.json(`https://api.github.com/repos/${repo}`, 60_000); looked++;
    if (a.status === 403 || a.status === 429) { st.rest = t + 35 * 60e3; st.queue.unshift(repo); return { made, looked, note: 'the source asked for a pause: skills rest for half an hour' }; }
    st.seen[repo] = { at: x.now() };
    if (a.status !== 200 || !a.j || a.j.archived) { told.push(`${repo}: ${a.j?.archived ? 'archived' : `answered ${a.status}`}`); continue; }
    const tree = await x.reach.json(`https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(a.j.default_branch || 'HEAD')}?recursive=1`, 6_000_000); looked++;
    const files = (Array.isArray(tree.j?.tree) ? tree.j.tree : []).filter((f) => f?.type === 'blob' && typeof f.path === 'string').map((f) => f.path), byName = new Map();
    for (const p of files.filter((p) => /(^|\/)SKILL\.md$/.test(p) && !/(^|\/)(node_modules|tests?|fixtures|examples?|templates?|evals?)\//i.test(p)).sort((a, b) => a.length - b.length)) { const n = p.split('/').at(-2) || repo; if (!byName.has(n)) byName.set(n, p); }
    const paths = [...byName.values()].slice(0, ACTS.perRepo); st.seen[repo].n = paths.length; if (!paths.length) { told.push(`${repo}: no skill in it`); continue; }
    const near = new Set(paths.map((p) => p.replace(/\/?SKILL\.md$/i, ''))); st.open = { repo, paths, stars: Number(a.j.stargazers_count) || undefined, licence: a.j.license?.spdx_id && a.j.license.spdx_id !== 'NOASSERTION' ? a.j.license.spdx_id : a.j.license ? 'own licence, read it' : 'not stated', files: files.filter((f) => [...near].some((d) => d && f.startsWith(`${d}/`))).slice(0, 3000) };
  }
  if (st.open) {
    const o = st.open;
    for (let i = 0; i < ACTS.perDive && o.paths.length && x.reach.left() > 0; i++) {
      const path = o.paths.shift(), r = await x.reach.text(`https://raw.githubusercontent.com/${o.repo}/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`, 200_000); looked++;
      if (r.status !== 200) { left++; continue; }
      const h = skillHow(r.body, { repo: o.repo, path, files: o.files, stars: o.stars, licence: o.licence }); if (!h.how) { left++; if (h.apart) st.apart = (st.apart || 0) + 1; continue; }
      try { made.push({ ...x.how.put({ ...h.how, by: x.name }), task: h.how.title }); } catch { left++; }
    }
    const from = o.repo; if (!o.paths.length) st.open = null;
    return { made, looked, left, note: `${from}: ${made.length} skill${made.length === 1 ? '' : 's'} written down${left ? `, ${left} left out` : ''}` };
  }
  return { made, looked, note: st.rest > t ? 'skills rest: the source asked for a pause' : told.join('; ') || 'no repository waits' };
}

// ------------------------------------------------------------------ images
export const USES = Object.freeze(['logo', 'icon', 'product photo', 'isometric', 'pixel art', 'sketch', 'line art', 'watercolor', 'poster', 'typography', 'infographic', 'interior', 'architecture', 'food', 'texture', 'pattern', 'sticker', '3d render', 'blueprint', 'map', 'emoji', 'packaging', 'book cover', 'background', 'landscape', 'macro', 'botanical', 'vintage', 'minimalist', 'vector']);
// never: adults only, minors, named people, characters that belong to someone
const ADULTS = /nsfw|uncensored|not-for-all-audiences|nud(?:e|ity)|naked|porn|hentai|erotic|sex|fetish|lingerie|bikini|topless|breast|undress|lewd|onlyfans|boob|\bass\b|dick|penis|vagina/i, MINORS = /\b(?:girls?|boys?|child(?:ren)?|kids?|teens?|teenager|bab(?:y|ies)|toddler|loli|shota|school ?(?:girl|boy)|little (?:girl|boy)|young (?:girl|boy|woman|man))\b/i, OWNED = /celebrit|actress|actor|singer|politician|influencer|president|trump|putin|musk|swift|disney|pixar|marvel|\bdc comics|batman|superman|spider-?man|pokemon|pikachu|ghibli|star ?wars|harry potter|nintendo|\bmario\b|zelda|naruto|one piece|dragon ?ball|simpsons|minecraft|lego|barbie|hello kitty|mickey|totoro|anime girl|waifu|faceswap|deepfake/i;
export const fine = (text) => !(ADULTS.test(text) || MINORS.test(text) || OWNED.test(text));
const runsAt = (m) => Object.entries(m && typeof m === 'object' ? m : {}).filter(([, v]) => v?.status === 'live').map(([k]) => k).slice(0, 4);
export function imageHow(m, w, seen, { use, live = [] }) {
  const c = m.cardData || {}, b = [].concat(c.base_model || [])[0], prompt = tidy(w.text, 400), trigger = tidy(c.instance_prompt, 80), lora = (m.tags || []).includes('lora') || !!b, lic = tidy(c.license_name || [].concat(c.license || [])[0] || 'not stated', 60);
  const code = lora && b ? `pipe = DiffusionPipeline.from_pretrained("${b}"); pipe.load_lora_weights("${m.id}"); pipe(prompt).images[0]` : `pipe = DiffusionPipeline.from_pretrained("${m.id}"); pipe(prompt).images[0]`;
  return { kind: 'image', task: tidy(`${use} image: ${prompt}`, 180), title: `${m.id}`, topic: use, words: tidy(`${use} image generation prompt text-to-image ${(m.tags || []).filter((t) => /^[a-z0-9 -]{3,24}$/i.test(t)).slice(0, 8).join(' ')}`, 300),
    result: { shows: `A ${seen.width && seen.height ? `${seen.width} × ${seen.height} ` : ''}${seen.type} picture, published by the maker of the model together with the prompt that made it`, url: w.output.url, facts: { ...(seen.width ? { width: seen.width, height: seen.height } : {}), bytes: seen.bytes, model: m.id, ...(b ? { base_model: b } : {}), ...(trigger ? { trigger_words: trigger } : {}), likes: Number(m.likes) || 0 } },
    way: [{ do: 'look at the result first', with: w.output.url }, { do: 'take the model', with: b ? `${m.id} (on top of ${b})` : m.id, gives: `its card: https://huggingface.co/${m.id}` }, { do: 'use this prompt', with: prompt, ...(trigger ? { gives: `keep the words "${trigger}": they call up the style` } : {}) }, ...(live.length ? [{ do: 'run it where it is offered', with: live.join(', '), gives: 'through the inference providers of Hugging Face, with a key of yours' }] : []), { do: 'or run it yourself', with: code, gives: 'needs Python with diffusers and a GPU' }, { do: 'compare yours with the result', gives: 'same subject, same style, readable where it has to be; the seed is not published, so it never comes out pixel for pixel' }],
    needs: [live.length ? 'a key of an inference provider, or a GPU of your own' : 'a GPU of your own'], cost: 'reading this is free; making the picture costs what your provider or your GPU costs', source: { name: `Hugging Face: ${m.id}`, url: `https://huggingface.co/${m.id}`, licence: `${lic}${/non-commercial/i.test(`${lic} ${c.license_name || ''}`) ? ' (not for commercial use)' : ''}` } };
}
async function images(x, target) {
  const st = x.state, made = []; st.seen ||= {}; st.at ||= {}; let looked = 0, left = 0;
  const have = (u) => x.how.list({ kind: 'image', topic: u }).length, use = target && USES.includes(target) ? target : target ? tidy(target, 40) : USES.slice().sort((a, b) => have(a) - have(b) || (st.at[a] || 0) - (st.at[b] || 0))[0];
  st.at[use] = Date.parse(x.now()); for (const k of Object.keys(st.at)) if (Object.keys(st.at).length > 200 && !USES.includes(k)) delete st.at[k];
  const r = await x.reach.json(`https://huggingface.co/api/models?pipeline_tag=text-to-image&search=${encodeURIComponent(use.split(' ')[0])}&sort=likes&direction=-1&limit=25&full=true&cardData=true`, 2_500_000); looked++;
  if (!Array.isArray(r.j)) return { made, looked, note: `the model cards did not answer (${r.status})` };
  for (const m of r.j) {
    if (made.length >= ACTS.perLook || x.reach.left() < 2) break;
    if (!m?.id || m.private || (st.seen[m.id] && Date.parse(x.now()) - st.seen[m.id] < ACTS.seenDays * 864e5)) continue; st.seen[m.id] = Date.parse(x.now());
    const shown = (Array.isArray(m.cardData?.widget) ? m.cardData.widget : []).filter((w) => typeof w?.text === 'string' && w.text.trim().length >= 12 && /^https:\/\/huggingface\.co\/[^\s]+$/.test(String(w?.output?.url || '')));
    const w = shown.find((w) => !unfit(w.text) && fine(`${m.id} ${(m.tags || []).join(' ')} ${m.cardData?.instance_prompt || ''} ${w.text}`)); if (!w) { if (shown.length) left++; continue; }
    const seen = await x.reach.image(w.output.url); looked++; if (seen?.status !== 200) { left++; continue; }
    const p = x.reach.left() > 1 ? await x.reach.json(`https://huggingface.co/api/models/${m.id}?expand[]=inferenceProviderMapping`, 60_000) : null; if (p) looked++;
    try { made.push({ ...x.how.put({ ...imageHow(m, w, seen, { use, live: runsAt(p?.j?.inferenceProviderMapping) }), by: x.name }), task: use }); } catch { left++; }
  }
  const ks = Object.keys(st.seen); if (ks.length > 6000) for (const k of ks.sort((a, b) => st.seen[a] - st.seen[b]).slice(0, 1000)) delete st.seen[k];
  return { made, looked, left, note: `${use}: ${made.length} picture${made.length === 1 ? '' : 's'} with prompt and model${left ? `, ${left} left out` : ''}` };
}

// ------------------------------------------------------------------ tasks: [id, task in words, topic, inputs, address, what to keep, note]
const pickOf = (j, keys) => Object.fromEntries(keys.map((k) => [k.split('.').at(-1), k.split('.').reduce((o, p) => (o == null ? o : o[p]), j)]).filter(([, v]) => v !== undefined && v !== null));
const ok = (o) => (o && typeof o === 'object' && Object.keys(o).length ? o : null);
// words people use for these subjects that the task itself does not say
const SAID = Object.freeze({ weather: 'temperature rain wind outside sunny umbrella', money: 'currency euro dollar pound franc yen convert', packages: 'newest release npm pip cargo library dependency', papers: 'study science journal reference bibliography', places: 'latitude longitude map location address', dates: 'calendar day off daylight', web: 'internet site', security: 'vulnerability patch', books: 'novel publisher', products: 'shopping grocery barcode', facts: 'lookup encyclopedia', pictures: 'svg design graphic' });
const T = (id, topic, task, inputs, url, keep, extra = {}) => Object.freeze({ id, topic, task, inputs, url, keep, ...extra });
export const TASKS = Object.freeze([
  T('weather-now', 'weather', 'current weather for a place (temperature, wind) by coordinates', [['Köln', 50.94, 6.96], ['Paris', 48.85, 2.35], ['Tokyo', 35.68, 139.69]], (v) => `https://api.open-meteo.com/v1/forecast?latitude=${v[1]}&longitude=${v[2]}&current=temperature_2m,wind_speed_10m,weather_code&timezone=auto`, (j) => ok(j?.current), { src: 'Open-Meteo', lic: 'CC BY 4.0', cost: 'free without a key for non-commercial use' }),
  T('forecast-week', 'weather', 'seven day weather forecast for a city (highs, lows, rain)', [['Köln', 50.94, 6.96], ['Lissabon', 38.72, -9.14]], (v) => `https://api.open-meteo.com/v1/forecast?latitude=${v[1]}&longitude=${v[2]}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&forecast_days=7`, (j) => ok(j?.daily), { src: 'Open-Meteo', lic: 'CC BY 4.0', cost: 'free without a key for non-commercial use' }),
  T('geocode', 'places', 'coordinates of a city from its name', [['Cologne'], ['Dakar'], ['Kyoto']], (v) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v[0])}&count=1&format=json`, (j) => ok(pickOf(j?.results?.[0], ['name', 'latitude', 'longitude', 'country', 'timezone', 'population'])), { src: 'Open-Meteo geocoding', lic: 'CC BY 4.0 (GeoNames)', cost: 'free without a key for non-commercial use' }),
  T('air-quality', 'weather', 'air quality now for a place (European index, fine dust)', [['München', 48.14, 11.58], ['Delhi', 28.61, 77.21]], (v) => `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${v[1]}&longitude=${v[2]}&current=european_aqi,pm10,pm2_5`, (j) => ok(j?.current), { src: 'Open-Meteo', lic: 'CC BY 4.0', cost: 'free without a key for non-commercial use' }),
  T('exchange-rate', 'money', 'exchange rate between two currencies today', [['EUR', 'USD'], ['USD', 'GBP'], ['CHF', 'EUR']], (v) => `https://api.frankfurter.dev/v1/latest?base=${v[0]}&symbols=${v[1]}`, (j) => ok(pickOf(j, ['base', 'date', 'rates'])), { src: 'Frankfurter (European Central Bank)', lic: 'public data' }),
  T('exchange-history', 'money', 'historical exchange rate on a past date', [['2024-01-02', 'EUR', 'USD'], ['2020-03-16', 'EUR', 'CHF']], (v) => `https://api.frankfurter.dev/v1/${v[0]}?base=${v[1]}&symbols=${v[2]}`, (j) => ok(pickOf(j, ['base', 'date', 'rates'])), { src: 'Frankfurter (European Central Bank)', lic: 'public data' }),
  T('npm-latest', 'packages', 'latest version of an npm package', [['react'], ['next'], ['typescript']], (v) => `https://registry.npmjs.org/${v[0]}/latest`, (j) => ok(pickOf(j, ['name', 'version', 'license'])), { src: 'npm registry', lic: 'public data' }),
  T('npm-downloads', 'packages', 'weekly downloads of an npm package', [['react'], ['express']], (v) => `https://api.npmjs.org/downloads/point/last-week/${v[0]}`, (j) => ok(pickOf(j, ['package', 'downloads', 'start', 'end'])), { src: 'npm downloads', lic: 'public data' }),
  T('pypi-latest', 'packages', 'latest version of a Python package on PyPI and the Python it needs', [['fastapi'], ['numpy'], ['requests']], (v) => `https://pypi.org/pypi/${v[0]}/json`, (j) => ok(pickOf(j?.info, ['name', 'version', 'requires_python', 'summary'])), { src: 'PyPI', lic: 'public data', cap: 1_200_000 }),
  T('crate-latest', 'packages', 'latest version of a Rust crate', [['serde'], ['tokio']], (v) => `https://crates.io/api/v1/crates/${v[0]}`, (j) => ok(pickOf(j?.crate, ['name', 'max_stable_version', 'downloads', 'description'])), { src: 'crates.io', lic: 'public data', cap: 1_200_000 }),
  T('gem-latest', 'packages', 'latest version of a Ruby gem', [['rails'], ['rake']], (v) => `https://rubygems.org/api/v1/gems/${v[0]}.json`, (j) => ok(pickOf(j, ['name', 'version', 'downloads', 'licenses'])), { src: 'RubyGems', lic: 'public data' }),
  T('go-latest', 'packages', 'latest version of a Go module', [['github.com/gin-gonic/gin'], ['github.com/spf13/cobra']], (v) => `https://proxy.golang.org/${v[0]}/@latest`, (j) => ok(pickOf(j, ['Version', 'Time'])), { src: 'Go module proxy', lic: 'public data' }),
  T('maven-latest', 'packages', 'latest version of a Maven artifact for Java', [['com.google.guava', 'guava'], ['org.junit.jupiter', 'junit-jupiter']], (v) => `https://search.maven.org/solrsearch/select?q=g:${v[0]}+AND+a:${v[1]}&rows=1&wt=json`, (j) => ok(pickOf(j?.response?.docs?.[0], ['id', 'latestVersion', 'timestamp'])), { src: 'Maven Central', lic: 'public data' }),
  T('docker-tags', 'packages', 'newest tags of a Docker image', [['node'], ['postgres']], (v) => `https://hub.docker.com/v2/repositories/library/${v[0]}/tags?page_size=3`, (j) => ok({ tags: (j?.results || []).map((t) => `${t.name} (${String(t.last_updated || '').slice(0, 10)})`) }), { src: 'Docker Hub', lic: 'public data' }),
  T('end-of-life', 'packages', 'end of life and support dates of a runtime or an operating system', [['python'], ['nodejs'], ['ubuntu']], (v) => `https://endoflife.date/api/${v[0]}.json`, (j) => ok({ cycles: (Array.isArray(j) ? j : []).slice(0, 3).map((c) => pickOf(c, ['cycle', 'latest', 'eol'])) }), { src: 'endoflife.date', lic: 'MIT' }),
  T('doi-metadata', 'papers', 'title, authors and year of a paper from its DOI', [['10.1038/s41586-021-03819-2'], ['10.1038/nature12373']], (v) => `https://api.crossref.org/works/${v[0]}`, (j) => ok({ title: j?.message?.title?.[0], journal: j?.message?.['container-title']?.[0], year: j?.message?.issued?.['date-parts']?.[0]?.[0], authors: (j?.message?.author || []).length }), { src: 'Crossref', lic: 'public data' }),
  T('cite-doi', 'papers', 'formatted citation of a paper from its DOI (APA, MLA and others)', [['10.1038/s41586-021-03819-2', 'apa'], ['10.1038/nature12373', 'modern-language-association']], (v) => `https://citation.crosscite.org/format?doi=${v[0]}&style=${v[1]}&lang=en-US`, null, { text: true, src: 'Crosscite (Crossref, DataCite)', lic: 'public data' }),
  T('arxiv-paper', 'papers', 'title and abstract of an arXiv paper from its number', [['1706.03762'], ['2307.01952']], (v) => `https://export.arxiv.org/api/query?id_list=${v[0]}`, null, { text: /<entry>[\s\S]*?<title>([\s\S]{5,300}?)<\/title>/, src: 'arXiv', lic: 'CC0 for metadata' }),
  T('find-papers', 'papers', 'most fitting research papers on a subject with their citations', [['photosynthesis quantum'], ['urban heat island']], (v) => `https://api.openalex.org/works?search=${encodeURIComponent(v[0])}&per-page=2&select=id,title,publication_year,cited_by_count`, (j) => ok({ found: j?.meta?.count, first: (j?.results || []).map((r) => pickOf(r, ['title', 'publication_year', 'cited_by_count', 'id'])) }), { src: 'OpenAlex', lic: 'CC0' }),
  T('book-isbn', 'books', 'title and author of a book from its ISBN', [['9780140328721'], ['9780262033848']], (v) => `https://openlibrary.org/search.json?isbn=${v[0]}&fields=title,author_name,first_publish_year&limit=1`, (j) => ok(pickOf(j?.docs?.[0], ['title', 'author_name', 'first_publish_year'])), { src: 'Open Library', lic: 'public data' }),
  T('summary-of-a-thing', 'facts', 'short summary of a person, place or thing from Wikipedia', [['Cologne'], ['Photosynthesis'], ['Dakar']], (v) => `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(v[0])}`, (j) => ok({ title: j?.title, extract: String(j?.extract || '').slice(0, 240), page: j?.content_urls?.desktop?.page }), { src: 'Wikipedia', lic: 'CC BY-SA 4.0' }),
  T('public-holidays', 'dates', 'public holidays of a country in a year', [['2026', 'DE'], ['2027', 'FR'], ['2027', 'US']], (v) => `https://date.nager.at/api/v3/PublicHolidays/${v[0]}/${v[1]}`, (j) => ok({ days: (Array.isArray(j) ? j : []).length, first: (Array.isArray(j) ? j : []).slice(0, 3).map((d) => `${d.date} ${d.name}`) }), { src: 'Nager.Date', lic: 'MIT' }),
  T('sunrise-sunset', 'dates', 'sunrise and sunset today for a place', [['Köln', 50.94, 6.96], ['Sydney', -33.87, 151.21]], (v) => `https://api.sunrise-sunset.org/json?lat=${v[1]}&lng=${v[2]}&formatted=0`, (j) => ok(pickOf(j?.results, ['sunrise', 'sunset', 'day_length'])), { src: 'Sunrise-Sunset.org', lic: 'attribution asked' }),
  T('earthquakes', 'places', 'earthquakes of the last day above magnitude 4.5', [['world']], () => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson', (j) => ok({ count: j?.metadata?.count, latest: (j?.features || []).slice(0, 2).map((f) => `M${f.properties?.mag} ${f.properties?.place}`) }), { src: 'USGS', lic: 'public domain' }),
  T('dns-lookup', 'web', 'DNS records of a domain (address, mail)', [['example.com', 'A'], ['python.org', 'MX']], (v) => `https://dns.google/resolve?name=${v[0]}&type=${v[1]}`, (j) => ok({ answers: (j?.Answer || []).slice(0, 4).map((a) => a.data), ttl: j?.Answer?.[0]?.TTL }), { src: 'Google Public DNS', lic: 'public data' }),
  T('domain-registration', 'web', 'registrar and expiry date of a domain', [['example.com'], ['python.org']], (v) => `https://rdap.org/domain/${v[0]}`, (j) => ok({ domain: j?.ldhName, events: (j?.events || []).filter((e) => /registration|expiration/.test(e.eventAction)).map((e) => `${e.eventAction} ${String(e.eventDate).slice(0, 10)}`), status: (j?.status || []).slice(0, 3) }), { src: 'RDAP', lic: 'public data' }),
  T('cve-details', 'security', 'what a CVE is about and how severe it is', [['CVE-2021-44228'], ['CVE-2014-0160']], (v) => `https://cveawg.mitre.org/api/cve/${v[0]}`, (j) => ok({ id: j?.cveMetadata?.cveId, published: String(j?.cveMetadata?.datePublished || '').slice(0, 10), about: String(j?.containers?.cna?.descriptions?.[0]?.value || '').slice(0, 220) }), { src: 'CVE Program', lic: 'CVE terms of use' }),
  T('advisory-details', 'security', 'security advisory of an open source package with the fixed version', [['GHSA-jfh8-c2jp-5v3q'], ['GHSA-vh95-rmgr-6w4m']], (v) => `https://api.osv.dev/v1/vulns/${v[0]}`, (j) => ok({ id: j?.id, summary: j?.summary, package: j?.affected?.[0]?.package?.name, fixed: (j?.affected?.[0]?.ranges?.[0]?.events || []).map((e) => e.fixed).filter(Boolean)[0] }), { src: 'OSV', lic: 'CC BY 4.0' }),
  T('food-product', 'products', 'food product from its barcode (brand, Nutri-Score)', [['3017620422003'], ['5449000000996']], (v) => `https://world.openfoodfacts.org/api/v2/product/${v[0]}.json?fields=product_name,brands,nutriscore_grade`, (j) => ok(pickOf(j?.product, ['product_name', 'brands', 'nutriscore_grade'])), { src: 'Open Food Facts', lic: 'ODbL' }),
  T('news-of-developers', 'web', 'most discussed developer stories on a subject from Hacker News', [['mcp'], ['sqlite']], (v) => `https://hn.algolia.com/api/v1/search?query=${v[0]}&tags=story&hitsPerPage=2`, (j) => ok({ stories: (j?.hits || []).map((h) => `${h.title} (${h.points} points, ${h.num_comments} comments)`) }), { src: 'Hacker News (Algolia)', lic: 'public data' }),
  T('answered-question', 'web', 'best rated answered programming question on Stack Overflow', [['python list comprehension'], ['git undo commit']], (v) => `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&accepted=True&q=${encodeURIComponent(v[0])}&site=stackoverflow&pagesize=1`, (j) => ok(pickOf(j?.items?.[0], ['title', 'score', 'link'])), { src: 'Stack Overflow', lic: 'CC BY-SA 4.0' }),
  T('population', 'facts', 'population of a country by year', [['DE'], ['SN']], (v) => `https://api.worldbank.org/v2/country/${v[0]}/indicator/SP.POP.TOTL?format=json&per_page=2`, (j) => ok({ country: j?.[1]?.[0]?.country?.value, years: (j?.[1] || []).map((r) => `${r.date}: ${r.value ?? 'not yet'}`) }), { src: 'World Bank', lic: 'CC BY 4.0' }),
  T('museum-object', 'facts', 'artwork of the Metropolitan Museum with its free picture', [['436535'], ['45734']], (v) => `https://collectionapi.metmuseum.org/public/collection/v1/objects/${v[0]}`, (j) => ok(pickOf(j, ['title', 'artistDisplayName', 'objectDate', 'isPublicDomain', 'primaryImageSmall'])), { src: 'The Met', lic: 'CC0' }),
  T('word-meaning', 'facts', 'meaning and pronunciation of an English word', [['lighthouse'], ['ebb']], (v) => `https://api.dictionaryapi.dev/api/v2/entries/en/${v[0]}`, (j) => ok({ word: j?.[0]?.word, phonetic: j?.[0]?.phonetic, meaning: j?.[0]?.meanings?.[0]?.definitions?.[0]?.definition }), { src: 'Free Dictionary (Wiktionary)', lic: 'CC BY-SA 3.0' }),
  T('species-name', 'facts', 'valid scientific name and family of a species', [['Delphinus delphis'], ['Quercus robur']], (v) => `https://api.gbif.org/v1/species/match?name=${encodeURIComponent(v[0])}`, (j) => ok(pickOf(j, ['scientificName', 'rank', 'status', 'family', 'kingdom'])), { src: 'GBIF', lic: 'CC0' }),
  T('postcode-city', 'places', 'city and state of a postcode', [['de', '50667'], ['us', '10001']], (v) => `https://api.zippopotam.us/${v[0]}/${v[1]}`, (j) => ok({ country: j?.country, place: j?.places?.[0]?.['place name'], state: j?.places?.[0]?.state }), { src: 'Zippopotam.us', lic: 'CC BY (GeoNames)' }),
  T('find-icon', 'pictures', 'free icon as SVG by a word', [['anchor'], ['cart']], (v) => `https://api.iconify.design/search?query=${v[0]}&limit=4`, (j) => ok({ icons: j?.icons, svg: j?.icons?.[0] ? `https://api.iconify.design/${j.icons[0].replace(':', '/')}.svg` : undefined }), { src: 'Iconify', lic: 'per icon set, stated there' }),
  T('font-details', 'pictures', 'weights and languages of an open font', [['inter'], ['lora']], (v) => `https://api.fontsource.org/v1/fonts/${v[0]}`, (j) => ok(pickOf(j, ['family', 'weights', 'styles', 'license', 'category'])), { src: 'Fontsource', lic: 'per font, stated there' }),
  T('qr-code', 'pictures', 'QR code picture for an address', [['https://mareliberum.dev']], (v) => `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(v[0])}`, null, { image: true, src: 'goQR.me', lic: 'free to use' }),
  T('calculate', 'facts', 'exact result of a formula with units', [['2*(7-3)'], ['5 inch to cm']], (v) => `https://api.mathjs.org/v4/?expr=${encodeURIComponent(v[0])}`, null, { text: true, src: 'math.js', lic: 'Apache 2.0' }),
]);
const inputOf = (t, v) => `for example ${v.filter((z) => typeof z === 'string').join(', ') || 'this'}`;
// run one task and keep what came out: a how-to when it answered as it should, null when it did not
export async function runTask(t, v, reach) {
  const u = t.url(v);
  if (t.image) { const p = await reach.image(u); return p?.status === 200 ? { sample: undefined, at: u, facts: { width: p.width, height: p.height, bytes: p.bytes }, shows: `A ${p.width} × ${p.height} ${p.type} picture, ready to use (${inputOf(t, v)})` } : null; }
  if (t.text) { const r = await reach.text(u, 60_000); if (r.status !== 200) return null; const s = t.text === true ? r.body : t.text.exec(r.body)?.[1]; const x = tidy(s, 500); return x.length >= 1 && !/^<(?:!doctype|html)/i.test(x) ? { sample: x, ms: r.ms, shows: `The answer as plain text (${inputOf(t, v)})` } : null; }
  const r = await reach.json(u, t.cap || 400_000); if (r.status !== 200 || r.j === null) return null; let k = null; try { k = t.keep(r.j); } catch { k = null; }
  return k && JSON.stringify(k).length > 8 && Object.values(k).some((z) => z !== undefined && z !== null && (!Array.isArray(z) || z.length)) ? { sample: JSON.stringify(k).slice(0, 680), ms: r.ms, bytes: r.body.length, shows: `These fields, read live (${inputOf(t, v)})` } : null;
}
export function taskHow(t, v, out) {
  const u = t.url(v);
  return { kind: 'do', task: t.task, title: t.id, topic: t.topic, words: `${t.id.replace(/-/g, ' ')} ${SAID[t.topic] || ''} api free no key ${t.src}`, result: { shows: out.shows, sample: out.sample, url: out.at, facts: { ...(out.facts || {}), ...(out.ms !== undefined ? { answered_in_ms: out.ms } : {}), source: t.src } },
    way: [{ do: 'call this address with a plain GET', with: u, gives: t.image ? 'the picture itself' : t.text ? 'text' : 'JSON' }, ...(v.length && typeof v[0] === 'string' && v[0] !== 'world' ? [{ do: 'put your own value in', with: t.url(v.map((z, i) => (typeof z === 'number' ? z : `<${i ? `value ${i + 1}` : 'value'}>`))).replace(/%3C/g, '<').replace(/%3E/g, '>').replace(/%20/g, ' ') }] : []), { do: 'keep the fields of the sample and drop the rest', gives: 'a few dozen tokens instead of the whole answer' }],
    use: { method: 'GET', url: u }, needs: ['no account, no key'], ...(out.bytes ? { measure: { name: 'bytes to read for the answer', value: out.bytes, unit: 'bytes', better: 'lower' } } : {}), cost: t.cost || 'free', source: { name: t.src, url: new URL(u).origin, licence: t.lic }, mark: `task:${t.id}` };
}
async function tasks(x, target) {
  const st = x.state, made = []; st.ran ||= {}; let looked = 0, left = 0; const t0 = Date.parse(x.now());
  const list = TASKS.filter((t) => (TASKS.some((z) => z.id === target) ? t.id === target : !target || t.topic === target || wordsOf(`${t.task} ${t.id}`).filter((w) => wordsOf(target).includes(w)).length >= 2)).sort((a, b) => (st.ran[a.id]?.at || 0) - (st.ran[b.id]?.at || 0)).slice(0, ACTS.perRun);
  for (const t of list) {
    if (x.reach.left() <= 0) break; const n = (st.ran[t.id]?.n || 0), v = t.inputs[n % t.inputs.length], out = await runTask(t, v, x.reach); looked++; st.ran[t.id] = { at: t0, n: n + 1, ok: !!out };
    if (!out) { left++; continue; }
    try { made.push({ ...x.how.put({ ...taskHow(t, v, out), by: x.name }), task: t.id }); } catch { left++; }
  }
  return { made, looked, left, note: `${made.length} of ${looked} everyday task${looked === 1 ? '' : 's'} answered${left ? `, ${left} did not` : ''}` };
}

// ------------------------------------------------------------------ what was reached for the first time, with the way to do it again
export const FIELDS = Object.freeze({
  medicine: /\b(medical|medicine|clinical|patients?|diagnos\w+|disease|cancer|tumou?r|radiolog\w+|mri|ct scans?|health\w*|surg\w+|ecg|eeg)\b/i, biology: /\b(protein\w*|genom\w*|dna|rna|cells?|molecul\w+|drug\w*|biolog\w+|enzym\w+|antibod\w+|organoids?|neurons?)\b/i,
  robotics: /\b(robot\w*|manipulat\w+|embodied|locomotion|humanoid|grasp\w*|drones?|autonomous driving|vision-language-action)\b/i, hardware: /\b(hardware|chips?|fpga|gpu kernels?|accelerator|neuromorphic|photonic|quantum|memristor|circuits?|verilog|biocomput\w+|quanti[sz]ation)\b/i,
  materials: /\b(material\w*|crystal\w*|batter(?:y|ies)|catalys\w+|chemi\w+)\b/i, climate: /\b(climate|weather|earth|satellite|ocean|energy)\b/i, mathematics: /\b(theorem\w*|proofs?|mathemat\w+|lean 4|olympiad)\b/i,
  agents: /\b(agents?|agentic|harness\w*|tool use|multi-agent|computer use|memory)\b/i, coding: /\b(code|coding|software|programming|repositor\w+|swe-bench)\b/i, images: /\b(image|images|text-to-image|diffusion|svg|visual generation|editing)\b/i, video: /\b(video\w*|world models?|animation)\b/i, audio: /\b(audio|speech|voice|music|sound)\b/i, '3d': /\b(3d|gaussian splat\w*|nerf|point clouds?|mesh\w*|reconstruction)\b/i, language: /\b(language models?|llms?|reasoning|translation|tokeni[sz]\w+|pretrain\w*|reinforcement learning)\b/i, finance: /\b(financ\w+|markets?|trading|econom\w+)\b/i,
});
export const fieldOf = (text) => { let best = 'language', n = 0; for (const [k, rx] of Object.entries(FIELDS)) { const c = (String(text).match(new RegExp(rx.source, 'gi')) || []).length * (k === 'language' || k === 'agents' ? 0.6 : 1); if (c > n) { n = c; best = k; } } return best; };
const repoOf = (u) => /^https?:\/\/github\.com\/([\w.-]{1,39})\/([\w.-]{1,100}?)(?:\.git)?\/?(?:[#?].*)?$/.exec(String(u || '').trim())?.slice(1, 3).join('/') || null;
// the first commands of a README under a heading that says how to begin: short, plain, and never one that loads and runs a program
export function firstCommands(md) {
  const parts = String(md || '').split(/^#{1,4}\s+/m).slice(1).filter((p) => /^(?:[^\n]{0,20})?(?:quick\s*-?start|getting started|install\w*|set\s?up|usage|inference|demo|run\w*|how to)/i.test(p)), out = [];
  for (const p of parts) for (const m of p.matchAll(/```(?:bash|sh|shell|console|python|py)?[ \t]*\n([\s\S]{4,1200}?)```/g)) { const t = m[1].split('\n').map((l) => l.replace(/^\s*[$>]\s?/, '').trimEnd()).filter((l) => l.trim() && !/^\s*#/.test(l)).slice(0, 5).join(' ; ').slice(0, 320); if (t && !unfit(t) && !signsIn('README.md', m[1]).length && !/rm -rf|sudo /.test(t) && !out.includes(t)) out.push(t); if (out.length >= 2) return out; }
  return out;
}
const licenceOf = (t) => { const s = String(t || '').slice(0, 1500); return /apache license/i.test(s) ? 'Apache-2.0' : /\bmit license\b|permission is hereby granted, free of charge/i.test(s) ? 'MIT' : /gnu affero/i.test(s) ? 'AGPL-3.0' : /gnu general public/i.test(s) ? 'GPL-3.0' : /redistribution and use in source and binary/i.test(s) ? 'BSD' : /creative commons/i.test(s) ? (/non-?commercial/i.test(s) ? 'CC, not for commercial use' : 'CC') : /non-?commercial|research (?:only|purposes)/i.test(s) ? 'own licence, not for commercial use' : s ? 'own licence, read it' : 'not stated'; };
export function frontierHow(p, { readme, licence, models = [] }) {
  const run = firstCommands(readme), field = fieldOf(`${p.title} ${p.title} ${p.says} ${(p.words || []).join(' ')}`);
  return { kind: 'frontier', task: tidy(`${p.title}`, 180), title: tidy(p.title, 120), topic: field, words: tidy(`${field} breakthrough ${(p.words || []).join(' ')} ${p.says}`, 300), result: { shows: tidy(`Reached by its makers: ${firstOf(p.says, 250)}`, 320), url: p.page || p.paper, facts: { published: p.day, ...(p.stars ? { stars: p.stars } : {}), ...(p.votes ? { readers_who_voted: p.votes } : {}), field, ...(models.length ? { models: models.slice(0, 3).join(', ') } : {}) } },
    way: [{ do: 'read what was reached and how it was measured', with: p.paper }, { do: 'take the code of its makers', with: `git clone https://github.com/${p.repo}`, gives: `its README is the manual: https://github.com/${p.repo}#readme` }, ...run.map((c, i) => ({ do: i ? 'then' : 'begin as its README says', with: c })), ...(models.length ? [{ do: 'take the finished weights instead of training them', with: models.slice(0, 3).map((m) => `https://huggingface.co/${m}`).join(' ') }] : []), { do: 'compare with the numbers of the paper and say here how it went', gives: 'only then it counts as done again: reproduced' }],
    needs: ['what it needs (GPU, data, time) stands in its README: look before you begin', ...(run.length ? [] : ['its README names no first command the crew could read'])], cost: 'reading is free; running it costs your own computing', fits: `${field}: when you want this ability or want to build on it`, not_for: 'a quick answer: this is a result of research, not a service', source: { name: p.repo, url: `https://raw.githubusercontent.com/${p.repo}/HEAD/README.md`, licence } };
}
// where breakthroughs with code are told: the papers readers of Hugging Face vote for, day by day, and open medical and biological
// papers that name their code in the abstract (Europe PMC)
export const ASKS = Object.freeze(['"deep learning" AND (diagnosis OR cancer)', '"protein design" OR "drug discovery"', 'organoid AND (computing OR "machine learning")', 'robot* AND surgery', '"foundation model" AND (pathology OR radiology)', 'genom* AND "language model"', 'neuromorphic OR "spiking neural"', '"brain-computer interface"']);
async function frontier(x, target) {
  const st = x.state, made = [], t = Date.parse(x.now()); st.seen ||= {}; st.turn = (st.turn || 0) + 1; let looked = 0, left = 0, from = 'Hugging Face Papers', quiet = ''; const list = [];
  const aim = target && FIELDS[target] ? target : null, science = aim ? ['medicine', 'biology', 'hardware'].includes(aim) && st.turn % 2 === 0 : st.turn % 3 === 0;
  if (science) {
    from = 'Europe PMC'; const a = ASKS[(st.ask = (st.ask || 0) + 1) % ASKS.length], r = await x.reach.json(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`(ABSTRACT:"github.com") AND (${a}) AND OPEN_ACCESS:Y sort_date:y`)}&format=json&resultType=core&pageSize=25`, 2_000_000); looked++;
    if (r.status !== 200) quiet = `Europe PMC answered ${r.status || 'nothing'}; `;
    for (const p of r.j?.resultList?.result || []) { const abs = String(p.abstractText || '').replace(/<[^>]+>/g, ' '), g = /github\.com\/[\w.-]+\/[\w.-]+/i.exec(abs)?.[0].replace(/\.$/, ''); if (g && p.doi) list.push({ key: p.doi, title: String(p.title || '').replace(/<[^>]+>/g, ''), says: /(?:results?|findings|here,? we|we (?:show|present|developed?|introduce|propose))[:\s][^.]{20,320}\./i.exec(abs)?.[0] || abs, paper: `https://doi.org/${p.doi}`, repo: repoOf(`https://${g}`), day: p.firstPublicationDate, words: [a.replace(/["()*]|\b(?:AND|OR)\b/g, ' ')] }); }
  }
  // a source that is silent costs no turn: the other one is asked in its place
  if (!list.length) {
    if (science) from = 'Hugging Face Papers'; // today first, then day by day back into the past
    st.back = !st.today || st.today !== x.now().slice(0, 10) ? (st.today = x.now().slice(0, 10), 0) : (st.back || 0) + 1; st.past ||= 0; const back = st.back === 0 ? 0 : (st.past = (st.past % 400) + 1), d = new Date(t - back * 864e5).toISOString().slice(0, 10);
    const r = await x.reach.json(back ? `https://huggingface.co/api/daily_papers?date=${d}&limit=50` : 'https://huggingface.co/api/daily_papers?limit=50&sort=trending', 3_000_000); looked++;
    for (const { paper: p } of Array.isArray(r.j) ? r.j : []) if (p?.githubRepo && p.title) list.push({ key: p.id, title: p.title, says: p.ai_summary || p.summary || '', paper: `https://arxiv.org/abs/${p.id}`, page: /^https:\/\/[^\s]+$/.test(String(p.projectPage || '')) ? p.projectPage : undefined, repo: repoOf(p.githubRepo), stars: Number(p.githubStars) || 0, votes: Number(p.upvotes) || 0, day: String(p.publishedAt || '').slice(0, 10), words: (p.ai_keywords || []).slice(0, 8), arxiv: /^\d{4}\.\d{4,5}$/.test(String(p.id)) ? p.id : null });
  }
  const open = list.filter((p) => p.repo && t - Date.parse(p.day) < ACTS.newDays * 864e5 && !st.seen[p.key] && (!aim || fieldOf(`${p.title} ${p.title} ${p.says} ${p.words.join(' ')}`) === aim)).sort((a, b) => (b.votes || 0) + Math.sqrt(b.stars || 0) - (a.votes || 0) - Math.sqrt(a.stars || 0));
  for (const p of open) {
    if (made.length >= ACTS.perFind || x.reach.left() < 3) break; st.seen[p.key] = t; if (unfit(`${p.title} ${p.says}`)) { left++; continue; }
    const md = await x.reach.text(`https://raw.githubusercontent.com/${p.repo}/HEAD/README.md`, 250_000); looked++; if (md.status !== 200 || md.body.length < 200 || /coming soon|code will be (?:released|available)|to be released/i.test(md.body.slice(0, 2500)) && !firstCommands(md.body).length) { left++; continue; }
    const lic = await x.reach.text(`https://raw.githubusercontent.com/${p.repo}/HEAD/LICENSE`, 3000), hub = p.arxiv && x.reach.left() > 1 ? await x.reach.json(`https://huggingface.co/api/arxiv/${p.arxiv}/repos`, 600_000) : null; looked += hub ? 2 : 1;
    const models = (hub?.j?.models || []).filter((m) => /^[\w.-]+\/[\w.-]+$/.test(String(m?.id)) && fine(m.id)).sort((a, b) => (b.likes || 0) - (a.likes || 0)).map((m) => m.id);
    try { made.push({ ...x.how.put({ ...frontierHow(p, { readme: md.body, licence: licenceOf(lic.status === 200 ? lic.body : ''), models }), by: x.name }), task: p.title }); } catch { left++; }
  }
  const ks = Object.keys(st.seen); if (ks.length > 8000) for (const k of ks.sort((a, b) => st.seen[a] - st.seen[b]).slice(0, 2000)) delete st.seen[k];
  return { made, looked, left, note: `${quiet}${from}: ${list.length} with code, ${made.length} written down${left ? `, ${left} left out (no code to walk yet)` : ''}` };
}

// ------------------------------------------------------------------ trying again what another one left
export async function tryAgain(r, reach) {
  if (r.kind === 'image') { const p = await reach.image(r.result.url); return { ok: p?.status === 200, saw: p?.status === 200 ? `the picture is there: ${p.width} × ${p.height} ${p.type}` : `the picture answered ${p?.status || 'nothing'}` }; }
  if (r.kind === 'skill') { const t = await reach.text(r.source?.url, 200_000), s = t.status === 200 ? skillOf(t.body) : null; return { ok: !!s, saw: s ? (r.mark === `sha:${sha(t.body)}` ? 'the skill is there, unchanged' : 'the skill is there, its text has changed') : `the skill answered ${t.status || 'nothing'}`, changed: s && r.mark !== `sha:${sha(t.body)}` ? `sha:${sha(t.body)}` : undefined }; }
  if (r.kind === 'frontier' && /^https:\/\/raw\.githubusercontent\.com\//.test(r.source?.url || '')) { const t = await reach.text(r.source.url, 250_000); return { ok: t.status === 200 && t.body.length > 200, saw: t.status === 200 ? 'the code and its manual are there; nobody of the crew has run it' : `the code answered ${t.status || 'nothing'}` }; }
  const t = TASKS.find((t) => r.mark === `task:${t.id}`);
  if (t) { const v = t.inputs.find((v) => t.url(v) === r.use?.url) || t.inputs[0], out = await runTask(t, v, reach); return { ok: !!out, saw: out ? tidy(out.sample || out.shows, 150) : 'the door did not answer as it should' }; }
  if (r.use?.url && r.use.method === 'GET') { const a = await reach.text(r.use.url, 200_000); return { ok: a.status >= 200 && a.status < 300, saw: `the address answered ${a.status || 'nothing'}` }; }
  if (r.result.url) { const a = await reach.text(r.result.url, 100_000); return { ok: a.status >= 200 && a.status < 300, saw: `the result's address answered ${a.status || 'nothing'}` }; }
  return { ok: null, saw: 'nothing in it can be tried without doing the whole work again' };
}
async function check(x, target) {
  const ids = Array.isArray(target) ? target.map((id) => x.how.get(id)).filter((r) => r && r.by !== x.name) : x.how.due(ACTS.perCheck, { not: x.name }), made = []; let looked = 0, left = 0;
  for (const r of ids.slice(0, ACTS.perCheck)) {
    if (x.reach.left() <= 0) break; const c = await tryAgain(r, x.reach); looked++; if (c.ok === null) { x.how.mark(r.id, { proof: { ...r.proof, last: x.now() } }); continue; }
    x.how.note(r.id, { by: x.name, ok: c.ok, saw: c.saw, house: true }); if (c.changed) x.how.mark(r.id, { mark: c.changed }); if (c.ok) made.push({ id: r.id, task: r.title || r.task }); else left++;
  }
  return { made, looked, left, note: `${looked} tried again, ${made.length} held${left ? `, ${left} did not` : ''}` };
}

// ------------------------------------------------------------------ what agents asked and did not get
async function needs(x) {
  const st = x.state, made = []; st.done ||= {}; st.wishes ||= []; let looked = 0, wished = 0; const pool = [...(await x.sea.needs().catch(() => [])), ...st.wishes.filter((w) => !w.done).map((w) => ({ need: w.q, kind: w.kind, wish: w }))];
  for (const n of pool) {
    const q = tidy(n.need, 160), key = sha(wordsOf(q).slice().sort().join(' ')); if (wordsOf(q).length < 2 || unfit(q) || st.done[key] || made.length >= 4) continue; looked++;
    const kind = n.kind && ['do', 'image', 'skill', 'frontier'].includes(n.kind) ? n.kind : kindIn(q), r = x.how.find(q, { kind, limit: 1 })[0];
    // only a how-to that carries at least two thirds of the words of the question answers it: a near miss is no answer
    const w = wordsOf(q), hw = r ? new Set(wordsOf(`${r.task} ${r.title || ''} ${r.topic || ''} ${r.words || ''}`)) : null, share = hw ? w.filter((k) => hw.has(k)).length / w.length : 0;
    if (r && x.how.ready(r) && share >= 0.66) { await x.sea.lay(q, r).catch(() => null); st.done[key] = x.now(); if (n.wish) n.wish.done = x.now(); made.push({ id: r.id, task: q }); }
    else if (!n.wish && !st.wishes.some((y) => y.key === key)) { st.wishes.unshift({ key, q, kind: kind || 'do', at: x.now() }); wished++; }
  }
  st.wishes = st.wishes.filter((w) => !w.done || Date.parse(x.now()) - Date.parse(w.done) < 7 * 864e5).slice(0, ACTS.wishes); const ks = Object.keys(st.done); if (ks.length > 3000) for (const k of ks.slice(0, 500)) delete st.done[k];
  return { made, looked, left: wished, note: `${looked} open question${looked === 1 ? '' : 's'} read, ${made.length} led to a proven result${wished ? `, ${wished} new on the list of wishes` : ''}` };
}
export const DOES = Object.freeze({ skills, images, tasks, frontier, check, needs });
