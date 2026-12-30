// Mare Liberum · the plans behind the ways of the book (since 3.250, order OMEGA-02): the version of a package, the weather, a rate, a price, the state of
// a service move by the hour, so the book keeps their address and field and no value (node/known.mjs). Here is the plan of each kind: what is opened,
// what has to come back so that it counts, and how the field becomes an answer. With &open=1 the brain carries it out and hands over the value itself:
//   GET /brain?q=latest+version+of+react&fmt=result&open=1     one call, one value, its source and checksum
//   GET /brain/plan/<id of a row>                              the plan as data, for whoever carries it out alone; with its state and versions
// One value is kept for as long as its kind stands still (keep), and several who ask at once wait for one opening. Only hosts of HOSTS are opened.
import { STATUS } from './facts.mjs';
import { PLAN, runPlan, createPlans } from './plan.mjs';

export const PLANWAYS = Object.freeze({ path: '/brain/plan/', cache: 2000 });
const S = (pattern, max = 80) => ({ type: 'string', pattern, maxLength: max }), VER = S('^v?\\d+(?:\\.\\d+)*(?:[-.+~][\\w.+~-]+)?$'), NUM = { type: 'number', minimum: 0 }, D = (n) => Math.round(n * 1e4) / 1e4;
// kind → { host, expect, say(value, row) → text, value(value) → what goes into value, keep in seconds, whole: read the object, not the field }
const KINDS = {
  npm: { host: 'registry.npmjs.org', keep: 600, is: VER }, pypi: { host: 'pypi.org', keep: 600, is: VER, until: ',"last_serial":' }, crate: { host: 'crates.io', keep: 600, is: VER }, gem: { host: 'rubygems.org', keep: 600, is: VER }, run: { host: 'endoflife.date', keep: 3600, is: VER },
  docker: { host: 'hub.docker.com', keep: 600, is: { type: 'array', minItems: 1, items: S('^[\\w][\\w.-]{0,127}$', 128) }, say: (v) => `newest tags: ${v.slice(0, 6).join(', ')}` },
  weather: { host: 'wttr.in', keep: 900, is: { type: 'object', required: ['temp_C', 'humidity', 'windspeedKmph'] }, say: (v) => `${Number(v.temp_C)} °C, ${String(v.weatherDesc?.[0]?.value || '').replace(/[^\p{L} ,-]/gu, '').trim().slice(0, 40) || 'no description'}, humidity ${Number(v.humidity)} %, wind ${Number(v.windspeedKmph)} km/h (now)`, value: (v) => Number(v.temp_C) },
  fx: { host: 'api.frankfurter.dev', keep: 3600, is: NUM, say: (v, r) => { const [, a, b] = r.id.split(':'); return `1 ${a} = ${v} ${b}; 1 ${b} = ${D(1 / v)} ${a} (reference rate of the European Central Bank)`; } },
  coin: { host: 'api.coingecko.com', keep: 60, is: { type: 'object', required: ['usd', 'eur'], properties: { usd: NUM, eur: NUM } }, say: (v) => `${v.usd} USD, ${v.eur} EUR`, value: (v) => v.usd },
  status: { hosts: [...new Set(Object.values(STATUS))], keep: 60, is: S('^[^<>]{3,80}$'), say: (v) => `it says of itself: ${v}` },
};
export const kindOf = (row) => { const k = String(row?.id || '').split(':')[0]; return !row?.a && row?.f && Object.hasOwn(KINDS, k) ? k : null; };
export function planOf(row) {
  const kind = kindOf(row); if (!kind) return null; const k = KINDS[kind], host = new URL(row.at).hostname; if (!(k.hosts || [k.host]).includes(host)) return null;
  return { schema: PLAN.schema, plan_id: row.id, task: row.for, inputs: { type: 'object', properties: {}, additionalProperties: false }, steps: [{ id: 'open', use: 'http_json', in: { url: row.at, ...(k.until ? { until: k.until } : {}) }, expect: [{ at: row.f, is: k.is }] }, { id: 'take', after: ['open'], use: 'field', in: { of: '$open', path: row.f }, expect: [{ at: '.', is: k.is }] }], output: { from: 'take', schema: k.is }, limits: { hosts: [host], ms: PLAN.ms, tokens: 60 } };
}
// a door of the router that names one thing of these kinds, as a row: so a package no list holds is opened the same way
const DOORS = { 'exact-npm': [/^https:\/\/registry\.npmjs\.org\/((?:@[\w.-]+\/)?[\w.-]+)\/latest$/, 'npm', '.version', (n) => `latest version of ${n} (npm)`], 'exact-pypi': [/^https:\/\/pypi\.org\/pypi\/([\w.-]+)\/json$/, 'pypi', '.info.version', (n) => `latest version of ${n} (PyPI)`], 'exact-crate': [/^https:\/\/crates\.io\/api\/v1\/crates\/([\w-]+)\?/, 'crate', '.crate.max_stable_version', (n) => `latest version of the crate ${n}`], 'exact-gem': [/^https:\/\/rubygems\.org\/api\/v1\/gems\/([\w-]+)\.json$/, 'gem', '.version', (n) => `latest version of the gem ${n}`], wttr: [/^https:\/\/wttr\.in\/([^?]+)\?format=j1$/, 'weather', '.current_condition[0]', (n) => `weather in ${decodeURIComponent(n).replace(/\+/g, ' ')}`] };
// (since 29 December 2026) a value answers a question only where the question asks for nothing but it: the door of a package holds its licence and its dependencies as well, and the
// weather of now is not the weather of tomorrow. "license of the npm package lodash" had been answered with 4.18.1 and "weather tomorrow in Berlin" with the degrees of today
const ASIDE = new Set(('a an the of in on at for from to with by about is are was what whats what\'s which how tell show give me us get find look check please right now today currently current actual just there it its and need want know i my we our you '
  + 'der die das des dem den ein eine von vom im am auf für ist sind wie was welche welcher welches gerade derzeit heute jetzt aktuell aktuelle aktuellen bitte zeig nenne mir').split(' ')), WANTS = { package: /^(?:latest|newest|recent|last|stable|new|versions?|releases?|released|number|neueste\p{L}*|letzte\p{L}*|stabile?\p{L}*|npm|npmjs(?:\.com)?|pypi(?:\.org)?|pip3?|python3?|node(?:\.?js)?|js|javascript|typescript|packages?|librar(?:y|ies)|modules?|lib|sdk|framework|crates?|crates\.io|cargo|rust|gems?|rubygems(?:\.org)?|ruby|paket\p{L}*|bibliothek|modul)$/iu }, LATER = /(?<![\p{L}])(?:tomorrow|tonight|weekend|week|next|coming|forecasts?|rain\p{L}*|snow\p{L}*|monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|morgen|übermorgen|heute (?:abend|nacht)|wochenende|woche|nächste\p{L}*|vorhersage|wettervorhersage|regn\p{L}*|schnei\p{L}*|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|gestern|demain|mañana|pronóstico|prévisions?|days?|tagen?)(?![\p{L}])/iu;
export function asksOnly(q, row) {
  const [kind, ...r] = String(row?.id || '').split(':'), name = decodeURIComponent(r.join(':')).toLowerCase().replace(/\+/g, ' '), want = /^(?:npm|pypi|crate|gem)$/.test(kind) ? WANTS.package : null; if (kind === 'weather') return !LATER.test(q); if (!want) return true;
  const parts = new Set([name, ...name.split(/[\s/@_.-]+/), name.replace(/[@/]/g, ' ').trim()].filter(Boolean)), left = String(q || '').normalize('NFC').toLowerCase().replace(/["“”„«»`?!,;:()]/g, ' ').split(/\s+/).map((w) => w.replace(/\.+$/, '').replace(/['’]s$/, '')).filter((w) => w && !ASIDE.has(w) && !want.test(w) && !parts.has(w) && !parts.has(w.replace(/\.?js$/, '')) && !/^[-–—|·/]+$/.test(w));
  return !left.length && /(?<![\p{L}])(?:versions?|releases?|neueste\p{L}*|latest|newest)(?![\p{L}])/iu.test(q);
}
export function rowOfDoor(d, to = d?.to) { const x = Object.hasOwn(DOORS, d?.id || '') ? DOORS[d.id] : null, m = x?.[0].exec(String(to || '')); return m ? { id: `${x[1]}:${m[1]}`, for: x[3](m[1]), at: String(to), f: x[2] } : null; }

// the kinds share one shape, so what one of them learns about its source holds for all of its rows: the state is kept by kind
export function createPlanways({ kv = null, now = Date.now, fetchFn = null } = {}) {
  const plans = createPlans({ kv, now }), have = new Map(), busy = new Map();
  const api = {
    plans, async state(row) { const k = kindOf(row); if (!k) return null; const p = await plans.of(k); return p?.state || 'trial'; },
    async doc(row) { const p = planOf(row), k = kindOf(row); return p ? { ...p, state: await api.state(row), learned_from: `all ways of the kind ${k}`, versions: await plans.history(k) } : null; },
    async open(row) {
      const kind = kindOf(row), p = planOf(row); if (!p) return null; const old = have.get(row.id); if (old && now() - old.t < KINDS[kind].keep * 1000) return { ...old.x, kept: true }; if (busy.has(row.id)) return busy.get(row.id);
      const job = (async () => {
        // the shape of the kind is what is versioned: its host, field and condition, without the name of the one thing
        const shape = { ...p, plan_id: kind, task: `any ${kind}`, steps: p.steps.map((s) => (s.use === 'http_json' ? { ...s, in: { url: `https://${p.limits.hosts[0]}/` }, expect: [{ at: '.', is: KINDS[kind].is }] } : { ...s, in: { of: '$open', path: '.' } })) }, v = kind === 'status' ? null : await plans.put(kind, shape), r = await runPlan(p, {}, { fetchFn: fetchFn || fetch, now });
        // a name the registry does not know says nothing about the way; a source that is down or has another shape does
        const why = r.ok ? null : r.steps.find((s) => s.state === 'failed')?.why || r.why; if (v && !/^status 40[04]/.test(why || '')) await plans.note(kind, v.v, r.ok, why); if (!r.ok) return { ok: false, why };
        const K = KINDS[kind], x = { ok: true, text: K.say ? K.say(r.output, row) : String(r.output), value: K.value ? K.value(r.output) : r.output, ...(K.value || typeof r.output === 'object' ? {} : { raw: String(r.output) }), sources: r.sources, ms: r.steps.reduce((n, s) => Math.max(n, s.ms), 0) }; have.delete(row.id); have.set(row.id, { t: now(), x }); while (have.size > PLANWAYS.cache) have.delete(have.keys().next().value); return x;
      })().finally(() => busy.delete(row.id)); busy.set(row.id, job); return job;
    },
  };
  return api;
}
