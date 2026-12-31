// Mare Liberum · every listed door asked as a buying program asks it (since 3.287): the example of its own listing, word for word, over the free way to the same work. It says for each door whether the answer came,
// in what time, and which of the fields the listing shows are missing. Nothing is paid, and the calls are marked as our own. Doors without a free way are named, not tried.
//   node tools/as-a-buyer.mjs [https://mareliberum.dev] [only this door]
// It is no proof (it needs the network and spends free looks): run it after a release that touches a door, and before a door is made known to a catalogue.
import { TRY, WIDE } from '../node/wide.mjs';

const base = String(process.argv[2] || 'https://mareliberum.dev').replace(/\/+$/, ''), only = process.argv[3], H = { 'user-agent': 'MareLiberum-session/1.0', accept: 'application/json' }, enc = encodeURIComponent, wide = new Set(WIDE.map((d) => d.id));
const q = (a) => Object.entries(a).map(([k, v]) => `${k}=${enc(typeof v === 'object' ? JSON.stringify(v) : v)}`).join('&');
// the free way to the same work; what the free answer leaves out by design stands in the second place
const FREE = { check: [(a) => `/check?${q(a)}`, ['fixes']], pack: [(a) => `/pack?${q(a)}`, []], deal: [(a) => `/deal?${q(a)}`, []], read: [(a) => `/read?${q(a)}`, ['tokens', 'warden']], customers: [(a) => `/customers?${q(a)}`, ['change_first', 'people', 'panel']], 'customers/ten': [(a) => `/customers/plan?${q(a)}`, ['average', 'missing_most']], pick: [(a) => `/pick?${q(a)}`, []], preflight: [(a) => `/earn/preflight?${q(a)}`, []], answer: [(a) => `/brain?q=${enc(a.q)}&fmt=beside`, ['question', 'quote', 'pages_to_read_on']], seller: [(a) => `/earn/buyers?who=${enc(a.host)}`, ['door', 'customers', 'others_of_its_kind', 'listed_in_catalogues']] };
const { resources } = await (await fetch(`${base}/.well-known/x402`, { headers: H })).json(); let bad = 0;
for (const u of resources) {
  const id = u.split('/x402/')[1]; if (!id || (only && id !== only)) continue; const r = await fetch(u, { headers: H }), t = r.headers.get('payment-required'); await r.body?.cancel(); if (r.status !== 402 || !t) { bad++; console.log(`FAIL ${id}: ${r.status}, no terms`); continue; }
  const { input, output } = JSON.parse(Buffer.from(t, 'base64').toString('utf8')).extensions.bazaar.info, a = input.queryParams || input.body, way = wide.has(id) ? [() => `${TRY.path}${id}?${q(a)}`, []] : FREE[id]; if (!way) { console.log(`---- ${id}: no free way`); continue; }
  const t0 = Date.now(), x = await fetch(`${base}${way[0](a)}`, { headers: H }).catch(() => null), j = await x?.json().catch(() => null), lacks = Object.keys(output.example || {}).filter((k) => k !== 'paid' && !way[1].includes(k) && !(j && k in j)), ok = x?.status === 200 && !lacks.length && !(id === 'customers/ten' && !j.pages); if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}: ${x?.status ?? 'no answer'} in ${((Date.now() - t0) / 1000).toFixed(1)} s${lacks.length ? `, lacks ${lacks.join(', ')}` : ''}${ok ? '' : ` · ${String(j?.error?.message || '').slice(0, 160)}`} · ${String(j?.says || j?.answer || '').slice(0, 100)}`); await new Promise((r1) => { setTimeout(r1, 700); });
}
console.log(bad ? `${bad} doors do not deliver their own example` : 'every door that has a free way delivers its own example'); process.exit(bad ? 1 : 0);
