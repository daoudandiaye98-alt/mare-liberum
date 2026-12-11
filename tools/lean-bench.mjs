// Mare Liberum · the lean bench (since 3.200): the 33 tasks of the published bench (/proof/tasks.json), measured with what the
// sea gives now. For each task: the short brain answer (fmt=compact), then its first step read lean (a pathway's page through
// the reader, /r/<page>, where /go/<id>?read=1 leads; a door's answer as it comes), and beside it the raw page the pathway
// leads to (/go/<id>), the same day. Tokens counted with o200k_base (js-tiktoken, as the bench of 24 Nov 2026).
//   node tools/lean-bench.mjs [base] > proof/bench-<day>-same.json      needs the network and js-tiktoken (npm i js-tiktoken)
// Its calls carry the session's user agent, which the sea counts nowhere.
import { readFileSync } from 'node:fs';

const B = (process.argv[2] || 'https://mareliberum.dev').replace(/\/+$/, ''), H = { 'user-agent': 'MareLiberum-session/1.0' };
const { getEncoding } = await import('js-tiktoken');
const enc = getEncoding('o200k_base'), tok = (s) => enc.encode(s).length;
const tasks = JSON.parse(readFileSync(new URL('../proof/tasks.json', import.meta.url), 'utf8')).tasks;
const get = async (u, accept) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 30_000);
  try { const r = await fetch(u, { headers: { ...H, ...(accept ? { accept } : {}) }, signal: c.signal }); return { status: r.status, text: Buffer.from(await r.arrayBuffer()).subarray(0, 800_000).toString('utf8') }; }
  catch { return { status: 0, text: '' }; } finally { clearTimeout(t); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];
for (const x of tasks) {
  const br = await get(`${B}/brain?q=${encodeURIComponent(x.task)}&fmt=compact&post=no`); let j = null; try { j = JSON.parse(br.text); } catch {}
  const p = (j?.paths || [])[0], d = (j?.doors || [])[0];
  let first = 'none', firstTokens = 0, rawPage = null;
  if (p?.go && x.url) { first = 'page through the reader'; firstTokens = tok((await get(`${B}/r/${x.url}`, 'text/markdown')).text); await wait(400); rawPage = tok((await get(p.go)).text); }
  else if (d?.to || d?.go) { first = 'door'; firstTokens = tok((await get(d.to || d.go)).text); }
  rows.push({ id: x.id, task: x.task, brain: tok(br.text), first, firstTokens, sea: tok(br.text) + firstTokens, rawPage });
  await wait(300);
}
const s = (a) => [...a].sort((p, q) => p - q), at = (a, f) => s(a)[Math.floor(a.length * f)];
const sea = rows.map((r) => r.sea), raw = rows.filter((r) => r.rawPage != null).map((r) => r.rawPage);
console.log(JSON.stringify({ date: new Date().toISOString().slice(0, 10), tokenizer: 'o200k_base', script: 'tools/lean-bench.mjs', sea: B,
  summary: { tasks: rows.length, seaMedian: at(sea, 0.5), seaP25: at(sea, 0.25), seaP75: at(sea, 0.75), rawPageMedian: at(raw, 0.5), rawPageTasks: raw.length, rawTimes: Math.floor(at(raw, 0.5) / at(sea, 0.5)) }, rows }, null, 1));
