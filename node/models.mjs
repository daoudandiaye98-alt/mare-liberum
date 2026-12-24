// Mare Liberum · what a language model costs and how much it takes (since 3.260). An agent that chooses a model, or counts what a job will cost, asks for the price of a million tokens and the
// window; and no model knows this of the ones made after it. OpenRouter keeps both for every model it passes on, open and without a key, and one call hands over the whole list. It is read every
// day with the book (node/knownread.mjs). It is one second-hand source (the maker's own page is the first), so an answer from it is never called verified, and it says whose price it is.
//   GET /facts/model-prices · "claude sonnet 5.6 price per million tokens" · "context window gpt-5.6 terra" · "claude opus price" (the newest of its line, by name)
import { wordsOf } from './quietkey.mjs';

export const MODELSOURCE = Object.freeze({ by: 'OpenRouter', licence: 'an open list, cited with its address', uri: 'https://openrouter.ai/api/v1/models', least: 150, daily: true, take: (t) => takeModels(JSON.parse(t)) });
const mio = (x) => { const n = Number(x) * 1e6; return Number.isFinite(n) && n >= 0 ? Number(n.toPrecision(6)) : null; }, short = (s, n) => String(s ?? '').replace(/[\p{Cc}\p{Cf}<>|]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// [id, name without its maker, maker, day, in, out, cached, [above, in, out] or 0, [batch in, out] or 0, free too, window, most out, what goes in, open weights]
export function takeModels(j) {
  const l = Array.isArray(j?.data) ? j.data : [], by = new Map(l.map((m) => [m.id, m])), out = [];
  for (const m of l) {
    if (typeof m.id !== 'string' || !/^[a-z0-9][\w.-]*\/[\w.-]{1,90}$/i.test(m.id) || m.id.startsWith('openrouter/') || !(m.architecture?.output_modalities || []).includes('text')) continue; const p = m.pricing || {}, a = mio(p.prompt), b = mio(p.completion); if (!(a > 0) || !(b > 0) || !(m.context_length > 0)) continue;
    const [maker, ...rest] = short(m.name, 90).split(': '), name = rest.join(': ') || maker, o = (p.overrides || []).filter((x) => x.min_prompt_tokens > 0 && mio(x.prompt) > 0)[0], h = by.get(`${m.id}:batch`)?.pricing;
    out.push([m.id, name, rest.length ? maker : m.id.split('/')[0], m.created > 0 ? new Date(m.created * 1000).toISOString().slice(0, 10) : null, a, b, mio(p.input_cache_read) || 0, o ? [o.min_prompt_tokens, mio(o.prompt), mio(o.completion)] : 0, h && mio(h.prompt) > 0 ? [mio(h.prompt), mio(h.completion)] : 0, by.has(`${m.id}:free`) ? 1 : 0, m.context_length, m.top_provider?.max_completion_tokens || 0, (m.architecture.input_modalities || []).slice(0, 5).map((x) => short(x, 12)).join(', '), m.is_open_weight ? 1 : 0]);
  }
  return out;
}
const usd = (n) => `$${n < 0.01 ? Number(n.toPrecision(2)) : n % 1 ? (Math.round(n * 1000) / 1000).toFixed(String(Math.round(n * 1000) / 1000).split('.')[1]?.length === 3 ? 3 : 2) : n}`, big = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const sayModel = ([id, name, maker, day, a, b, cached, over, batch, free, window, most, takes, open]) => `${usd(a)} in and ${usd(b)} out for a million tokens${cached ? `, ${usd(cached)} for input out of the cache` : ''}${over ? `; from ${big(over[0])} tokens of input on ${usd(over[1])} and ${usd(over[2])}` : ''}${batch ? `; as a batch ${usd(batch[0])} and ${usd(batch[1])}` : ''}. Window ${big(window)} tokens${most && most < window ? `, up to ${big(most)} out` : ''}${takes && takes !== 'text' ? `; takes ${takes}` : ''}${open ? '; open weights' : ''}${free ? '; a free variant with limits too' : ''} (OpenRouter, where it is ${id}${day ? `, since ${day}` : ''})`;

// ---------------------------------------------------------------- asked
const cut = (s) => wordsOf(String(s).replace(/[()]/g, ' ')), ASK = new Set(cut('price prices pricing cost costs preis preise kosten kostet context window kontext kontextfenster token tokens size length output input batch cache cached max maximum limit rate usd dollar teuer expensive cheap modalities'));
const FREE = new Set([...ASK, ...cut('per million mio mtok 1m 1k 1 million thousand api model models modell llm large language long big how much in out and or for from to und pro für von does do can could take takes accept kontextlänge fenster groß lang ausgabe eingabe openrouter ai tier standard list long-context release date released open weights 2026')]);
const MAKER = new Set(cut('anthropic openai google meta mistral mistralai deepseek qwen alibaba xai x-ai spacexsi moonshotai moonshot z.ai zhipu nvidia amazon cohere microsoft minimax tencent baidu')), LATER = /^(?:\d{4}|\d{6,8}|preview|exp|instruct|latest|it)$/, VERSION = /^v?\d+(?:\.\d+)*$/;
const shapes = new WeakMap(), shapesOf = (rows) => { let s = shapes.get(rows); if (!s) shapes.set(rows, s = rows.map((r) => { const forms = [cut(r[1]), cut(r[0].split('/')[1])].map((w) => [...new Set(w)]), line = new Set(forms.flat()); return { r, forms, line }; })); return s; };
// every word of a model's name has to be there and every other word has to ask; the most words win, a day in the name that nobody said counts against it, then the newest
export function findModel(text, rows) {
  if (!rows?.length) return null; const w = wordsOf(text); if (w.length < 2 || w.length > 14 || !w.some((x) => ASK.has(x))) return null; const has = new Set(w); let best = null;
  const said = w.filter((x) => !FREE.has(x)), better = (n, r) => { if (!best || n > best.n || (n === best.n && (r[3] || '') > (best.r[3] || ''))) best = { n, r }; };
  for (const { r, forms, line } of shapesOf(rows)) for (const f of forms) {
    const must = f.filter((x) => !LATER.test(x)), own = must.filter((x) => !(x === 'claude' && must.length > 2 && !has.has('claude'))); if (!own.length || !own.every((x) => has.has(x)) || !said.every((x) => line.has(x) || (MAKER.has(x) && cut(`${r[2]} ${r[0].split('/')[0]}`).includes(x)))) continue; better(own.length * 4 + f.reduce((n, x) => n + (!LATER.test(x) ? 0 : has.has(x) ? 2 : -1), 0), r);
  }
  if (best) return best.r;
  // no version said: the newest of the line, when the rest of the name is all there ("claude opus price")
  if (said.length < 2 || said.some((x) => VERSION.test(x))) return null; let r1 = null; for (const { r, forms } of shapesOf(rows)) for (const f of forms) { const line = f.filter((x) => !LATER.test(x) && !VERSION.test(x)); if (line.length === said.filter((x) => !MAKER.has(x) || line.includes(x)).length && line.length >= 2 && line.every((x) => has.has(x)) && (!r1 || (r[3] || '') > (r1[3] || ''))) r1 = r; }
  return r1;
}
export const saysOfModel = (r) => { const n = [...new Set([r[1].toLowerCase().replace(/[()]/g, ''), r[0].split('/')[1]])]; return n.flatMap((x) => ['price', 'pricing', 'cost', 'price per million tokens', 'api price', 'context window', 'context length', 'context size', 'max output tokens'].map((a) => `${x} ${a}`)); };
