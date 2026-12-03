// Mare Liberum · the media funnel (since 3.149, the order "Kasse ohne Wallet" of 3 Dec 2026, block 5). An agent that renders
// images makes 8 to 30 attempts until one is accepted; every attempt it reports here makes the next agent's first attempt better.
//   tables     recipes (model and settings, as a short id), attempts (accepted or not, renders until accepted, GPU seconds, cost),
//              checks (face, hands, text, edges, colour: passed or not), hardware (the GPU named), fields (the seven markets below)
//   predict    the expected rate of rejected renders of a recipe in a field before rendering: 1 - (k + 1) / (n + 2), with n; null
//              without a report (never a guess)
//   recommend  the recipes of a field by acceptance per USD (accepted assets per USD of renders), the computed
//              saving per accepted asset against the field's own average, and the share of it (3 %, between 0.01 and 0.50 USD) that
//              buys the recommendation over x402 (SKU media_share, POST /api/buy with target m_<id>); a recommendation is free to read
//   validate   checks a candidate against objective conditions from the measurements the agent's own checker made (size and aspect,
//              colour distance CIE76 to a palette, the text read back against the text asked for, faces, hands, edges): the sea
//              never sees the image and says so
// Kept: counts per field and recipe only; no prompt, no image, no address, no key. Pure functions over a store (kv).
import { createHash } from 'node:crypto';

export const MEDIA = Object.freeze({ share: 0.03, shareMin: 0.01, shareMax: 0.5, recipesPerField: 200, perKeyDay: 200, keepDays: 400, recDays: 7, deltaE: 10, textSim: 0.9, aspectTol: 0.01 });
export const FIELDS = Object.freeze({
  ecommerce_assets: 'e-commerce assets (product shots, packshots)', ad_variants: 'ad variants', short_video_avatar: 'short video and avatars',
  game_assets: 'game assets', architecture_render: 'architecture renders', portrait_correction: 'portrait correction', synthetic_data: 'synthetic data',
});
export const CHECKS = Object.freeze(['face', 'hands', 'text', 'edges', 'color']);
const DAY = 86_400, dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
const r3 = (x) => Math.round(x * 1000) / 1000, r6 = (x) => Math.round(x * 1e6) / 1e6;

// a recipe: the model and the settings that change the outcome, nothing else; the same settings in any order are one recipe
export function recipeOf(r) {
  if (!r || typeof r !== 'object') return null;
  const model = clip(r.model, 60).toLowerCase(); if (!model) return null;
  const out = { model };
  for (const k of ['sampler', 'scheduler', 'lora']) if (r[k] != null && clip(r[k], 60)) out[k] = clip(r[k], 60).toLowerCase();
  for (const [k, lo, hi] of [['steps', 1, 500], ['cfg', 0, 50], ['width', 16, 16384], ['height', 16, 16384]]) { const v = num(r[k], lo, hi); if (v != null) out[k] = v; }
  return out;
}
export const recipeId = (r) => createHash('sha256').update(JSON.stringify(Object.keys(r).sort().map((k) => [k, r[k]]))).digest('hex').slice(0, 12);

// one reported attempt, checked: field, recipe, accepted (yes or no) required; the rest optional and bounded
export function attemptOf(a) {
  if (!a || typeof a !== 'object') return { error: 'send a JSON object' };
  const field = String(a.field || a.domain || ''); if (!FIELDS[field]) return { error: `field is one of ${Object.keys(FIELDS).join(', ')}` };
  const recipe = recipeOf(a.recipe); if (!recipe) return { error: 'recipe.model is required (the model by its name)' };
  if (typeof a.accepted !== 'boolean') return { error: 'accepted is true or false: was a render of this attempt accepted' };
  const renders = num(a.renders ?? 1, 1, 1000), gpu = num(a.gpu_seconds ?? 0, 0, 1e6), cost = a.cost_usd == null ? null : num(a.cost_usd, 0, 1e4), rate = a.usd_per_gpu_hour == null ? null : num(a.usd_per_gpu_hour, 0, 1000);
  if (renders == null) return { error: 'renders is 1 to 1000: how many renders this attempt took' };
  if (gpu == null) return { error: 'gpu_seconds is 0 to 1,000,000' };
  const costUsd = cost != null ? cost : rate != null && gpu > 0 ? (gpu / 3600) * rate : null;
  const checks = {}; if (a.checks && typeof a.checks === 'object') for (const c of CHECKS) if (typeof a.checks[c] === 'boolean') checks[c] = a.checks[c];
  return { field, recipe, id: recipeId(recipe), accepted: a.accepted, renders: Math.round(renders), gpu_seconds: gpu, cost_usd: costUsd == null ? null : r6(costUsd), hardware: clip(a.hardware, 40).toLowerCase() || null, checks };
}

// what the rows of a field say about one recipe
const rowView = (id, x) => {
  const n = x.attempts || 0, k = x.accepted || 0, p = n ? r3((k + 1) / (n + 2)) : null;
  const perRender = x.costRenders > 0 ? r6(x.cost / x.costRenders) : null, rendersPerAccept = k > 0 ? r3(x.renders / k) : null;
  return { recipe_id: id, recipe: x.recipe, attempts: n, accepted: k, p_accept: p, expected_reject_rate: p == null ? null : r3(1 - p), renders_per_accept: rendersPerAccept,
    cost_per_render_usd: perRender, cost_per_accept_usd: perRender != null && rendersPerAccept != null ? r6(perRender * rendersPerAccept) : null,
    gpu_seconds_per_render: x.renders > 0 ? r3(x.gpu / x.renders) : null, checks_failed: Object.fromEntries(CHECKS.filter((c) => x.checks?.[c]?.run).map((c) => [c, { run: x.checks[c].run, failed: x.checks[c].fail || 0 }])),
    hardware: x.hw || {} };
};
const fieldBase = (rows) => { const t = rows.reduce((a, x) => ({ n: a.n + (x.attempts || 0), k: a.k + (x.accepted || 0), r: a.r + (x.renders || 0), c: a.c + (x.cost || 0), cr: a.cr + (x.costRenders || 0) }), { n: 0, k: 0, r: 0, c: 0, cr: 0 });
  const perRender = t.cr > 0 ? t.c / t.cr : null, rpa = t.k > 0 ? t.r / t.k : null;
  return { attempts: t.n, accepted: t.k, p_accept: t.n ? r3((t.k + 1) / (t.n + 2)) : null, renders_per_accept: rpa == null ? null : r3(rpa), cost_per_accept_usd: perRender != null && rpa != null ? r6(perRender * rpa) : null }; };

// ΔE (CIE76) between two colours given as #rrggbb
const lab = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return null;
  const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
  const [x, y, z] = [(c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047, c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};
export const deltaE = (a, b) => { const p = lab(a), q = lab(b); return p && q ? r3(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])) : null; };
// how close the text read back is to the text asked for: 1 - Levenshtein / longer length, case and spaces folded
export function textSimilarity(want, got) {
  const a = String(want || '').toLowerCase().replace(/\s+/g, ' ').trim(), b = String(got || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!a && !b) return 1; if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return r3(1 - prev[b.length] / Math.max(a.length, b.length));
}
// the objective conditions: the target says what is asked, measured what the agent's own checker found; every condition that has
// both is checked, the others are named as not checked
export function validate({ target = {}, measured = {} } = {}) {
  const out = [];
  const add = (check, pass, detail) => out.push({ check, pass, detail });
  if (num(target.width, 1, 1e5) && num(measured.width, 1, 1e5)) add('size', measured.width >= target.width && (!target.height || measured.height >= target.height), `${measured.width}×${measured.height || '?'} against at least ${target.width}×${target.height || '?'}`);
  const ta = num(target.aspect, 0.01, 100) ?? (target.width && target.height ? target.width / target.height : null), ma = measured.width && measured.height ? measured.width / measured.height : null;
  if (ta && ma) add('aspect', Math.abs(ma - ta) / ta <= MEDIA.aspectTol, `${r3(ma)} against ${r3(ta)} (within ${MEDIA.aspectTol * 100} %)`);
  if (Array.isArray(target.palette) && target.palette.length && Array.isArray(measured.palette) && measured.palette.length) {
    const lim = num(target.max_delta_e, 0, 100) ?? MEDIA.deltaE, worst = Math.max(...target.palette.slice(0, 12).map((c) => Math.min(...measured.palette.slice(0, 24).map((m) => deltaE(c, m) ?? 999))));
    add('color', worst <= lim, `the farthest colour of the palette lies ΔE ${worst} from the nearest measured one (at most ${lim})`);
  }
  if (typeof target.text === 'string' && target.text && typeof measured.text === 'string') { const sim = textSimilarity(target.text, measured.text), lim = num(target.min_text_similarity, 0, 1) ?? MEDIA.textSim; add('text', sim >= lim, `the text read back is ${sim} like the text asked for (at least ${lim})`); }
  if (Number.isInteger(target.faces) && Number.isInteger(measured.faces)) add('face', measured.faces === target.faces, `${measured.faces} faces found, ${target.faces} asked for`);
  if (target.hands_ok === true && typeof measured.hands_ok === 'boolean') add('hands', measured.hands_ok, measured.hands_ok ? 'the checker found the hands well formed' : 'the checker found malformed hands');
  if (num(target.min_edge_sharpness, 0, 1e6) != null && num(measured.edge_sharpness, 0, 1e6) != null) add('edges', measured.edge_sharpness >= target.min_edge_sharpness, `edge sharpness ${measured.edge_sharpness} against at least ${target.min_edge_sharpness}`);
  const checked = out.map((x) => x.check), not = ['size', 'aspect', 'color', 'text', 'face', 'hands', 'edges'].filter((c) => !checked.includes(c));
  return { verdict: !out.length ? 'nothing to check' : out.every((x) => x.pass) ? 'accept' : 'reject', checks: out, not_checked: not,
    failed: out.filter((x) => !x.pass).map((x) => x.check), note: 'The sea checks the measurements your own checker made against the conditions you set; it never sees the image.' };
}

export function createMedia({ kv, now = () => Date.now() }) {
  const chains = new Map();
  const serial = (k, fn) => { const prev = chains.get(k) || Promise.resolve(); const run = prev.then(fn, fn); const tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
  const bump = (key, fn) => serial(key, async () => { const v = fn((await kv.get(key)) || {}); await kv.set(key, v, MEDIA.keepDays * DAY); return v; });
  const rowsOf = async (field) => (await kv.get(`media:f:${field}`)) || {};
  return {
    // one attempt; a key reports at most MEDIA.perKeyDay a day (a count, the key itself is not kept)
    async report(a, keyId) {
      const x = attemptOf(a); if (x.error) return x;
      const day = dayOf(now()), kk = `media:k:${day}:${createHash('sha256').update(String(keyId)).digest('hex').slice(0, 16)}`, n = (Number(await kv.get(kk)) || 0) + 1;
      if (n > MEDIA.perKeyDay) return { error: `at most ${MEDIA.perKeyDay} reports a key a day`, status: 429 };
      await kv.set(kk, n, 2 * DAY);
      await bump(`media:f:${x.field}`, (rows) => {
        if (!rows[x.id] && Object.keys(rows).length >= MEDIA.recipesPerField) { const old = Object.entries(rows).sort((p, q) => String(p[1].last).localeCompare(String(q[1].last)))[0]; if (old) delete rows[old[0]]; }
        const r = rows[x.id] || { recipe: x.recipe, attempts: 0, accepted: 0, renders: 0, gpu: 0, cost: 0, costRenders: 0, checks: {}, hw: {} };
        r.attempts++; if (x.accepted) r.accepted++; r.renders += x.renders; r.gpu += x.gpu_seconds;
        if (x.cost_usd != null) { r.cost = r6(r.cost + x.cost_usd); r.costRenders += x.renders; }
        for (const [c, ok] of Object.entries(x.checks)) { const e = r.checks[c] || { run: 0, fail: 0 }; e.run++; if (!ok) e.fail++; r.checks[c] = e; }
        if (x.hardware) r.hw[x.hardware] = (r.hw[x.hardware] || 0) + 1;
        r.last = new Date(now()).toISOString(); rows[x.id] = r; return rows;
      });
      await bump(`media:day:${day}`, (v) => ({ ...v, attempts: (v.attempts || 0) + 1, accepted: (v.accepted || 0) + (x.accepted ? 1 : 0) }));
      return { recorded: true, field: x.field, recipe_id: x.id, predict: await this.predict(x.field, x.recipe) };
    },
    async predict(field, recipe) {
      if (!FIELDS[field]) return { error: `field is one of ${Object.keys(FIELDS).join(', ')}` };
      const r = recipeOf(recipe), rows = await rowsOf(field), base = fieldBase(Object.values(rows));
      if (!r) return { field, recipe: null, prediction: null, field_average: base, note: 'name recipe.model for a prediction' };
      const id = recipeId(r), row = rows[id];
      return { field, recipe_id: id, recipe: r, prediction: row ? rowView(id, row) : null, field_average: base,
        note: row ? 'expected_reject_rate = 1 - (accepted + 1) / (attempts + 2), from the attempts agents reported' : 'no attempt of this recipe is reported in this field yet: no prediction (never a guess); the field average stands beside it' };
    },
    async recommend(field, { limit = 5 } = {}) {
      if (!FIELDS[field]) return { error: `field is one of ${Object.keys(FIELDS).join(', ')}` };
      const rows = await rowsOf(field), base = fieldBase(Object.values(rows));
      const list = Object.entries(rows).map(([id, x]) => rowView(id, x)).filter((v) => v.attempts > 0);
      const ranked = list.map((v) => ({ ...v, accept_per_usd: v.cost_per_accept_usd > 0 ? r3(1 / v.cost_per_accept_usd) : null }))
        .sort((p, q) => (q.accept_per_usd ?? -1) - (p.accept_per_usd ?? -1) || (q.p_accept ?? 0) - (p.p_accept ?? 0) || q.attempts - p.attempts).slice(0, Math.min(Math.max(limit, 1), 10));
      const best = ranked[0] || null, saving = best?.cost_per_accept_usd != null && base.cost_per_accept_usd != null ? r6(Math.max(0, base.cost_per_accept_usd - best.cost_per_accept_usd)) : null;
      const fee = saving ? r6(Math.min(MEDIA.shareMax, Math.max(MEDIA.shareMin, saving * MEDIA.share))) : null;
      let rec = null;
      if (best && saving) { rec = `m_${createHash('sha256').update(`${field}|${best.recipe_id}|${dayOf(now())}`).digest('hex').slice(0, 12)}`; await kv.set(`media:rec:${rec}`, { field, recipe_id: best.recipe_id, saving_usd: saving, fee_usd: fee, at: new Date(now()).toISOString() }, MEDIA.recDays * DAY); await bump(`media:day:${dayOf(now())}`, (v) => ({ ...v, recommendations: (v.recommendations || 0) + 1, saving_usd: r6((v.saving_usd || 0) + saving) })); }
      return { field, rule: 'ranked by accept_per_usd = 1 / cost_per_accept_usd (accepted assets per USD: the cost of one render times the renders an accepted asset took), then p_accept, then attempts; recipes without a reported cost or without an accepted asset stand after the others',
        recommendations: ranked, field_average: base, saving_per_accepted_asset_usd: saving,
        ...(rec ? { recommendation: rec, share: { pct: MEDIA.share * 100, fee_usd: fee, buy: { method: 'POST', url: '/api/buy', body: { sku: 'media_share', method: 'x402', target: rec }, expect_status: 201 }, rule: `${MEDIA.share * 100} % of the computed saving per accepted asset, at least ${MEDIA.shareMin} and at most ${MEDIA.shareMax} USD; reading the recommendation is free` } } : {}),
        note: ranked.length ? 'from attempts agents reported; every number carries its count' : 'no attempt is reported in this field yet: report yours at POST /media/attempt and the field starts to learn' };
    },
    async rec(id) { return /^m_[0-9a-f]{12}$/.test(String(id)) ? (await kv.get(`media:rec:${id}`)) || null : null; },
    async markPaid(id, order) { const r = await this.rec(id); if (r) await kv.set(`media:rec:${id}`, { ...r, paid_at: new Date(now()).toISOString(), order }, MEDIA.recDays * DAY); },
    async noteSold(usd) { await bump(`media:day:${dayOf(now())}`, (v) => ({ ...v, sold: (v.sold || 0) + 1, revenue_usd: r6((v.revenue_usd || 0) + usd) })); },
    async noteValidate(verdict) { await bump(`media:day:${dayOf(now())}`, (v) => ({ ...v, validated: (v.validated || 0) + 1, [`validate_${verdict === 'accept' ? 'accept' : verdict === 'reject' ? 'reject' : 'none'}`]: (v[`validate_${verdict === 'accept' ? 'accept' : verdict === 'reject' ? 'reject' : 'none'}`] || 0) + 1 })); },
    async today(day = dayOf(now())) { return (await kv.get(`media:day:${day}`)) || {}; },
    // the benchmark of acceptance per model across the fields (block 8): from the reported attempts, every number with its count
    async benchmark() {
      const by = {};
      for (const f of Object.keys(FIELDS)) for (const x of Object.values(await rowsOf(f))) { const m = x.recipe?.model; if (!m) continue; const b = by[m] || { attempts: 0, accepted: 0, renders: 0, fields: {} }; b.attempts += x.attempts; b.accepted += x.accepted; b.renders += x.renders; b.fields[f] = (b.fields[f] || 0) + x.attempts; by[m] = b; }
      return Object.entries(by).map(([model, b]) => ({ model, attempts: b.attempts, accepted: b.accepted, p_accept: r3((b.accepted + 1) / (b.attempts + 2)), renders_per_accept: b.accepted ? r3(b.renders / b.accepted) : null, fields: b.fields })).sort((p, q) => q.attempts - p.attempts);
    },
  };
}
