// Mare Liberum · the bridge (since 3.237, Daouda, 17 Dec 2026: "all automated tasks that still run through Claude chats shall run in the sea
// itself, on our server, steered by Poseidon, so that they do not use up our quota"). Six duties that sessions of a language model did
// until then, done by the node, with rules and numbers only. The times are those of Cologne:
//   till      every 5 minutes    every new payment: card, x402, toll, a transfer on the chain; the bell rings
//   lookout   every hour         a dozen doors as a visitor sees them, the first answer of the brain, demand, assistants, the dock
//   council   05:43 and 12:43    six voices with one number each, one decision: what the crew (node/crew.mjs) does first
//   day       20:52              the day in figures, the one number that falls furthest short, the one change that follows from the rules
//   night     02:50              the self-check of the till (tools/selfcheck.mjs in a process of its own), the ledgers, the dock
//   seeds     06:37              domains that joined and sellers that were met, kept for the next build; the open record, month by month
// What a language model did here and these rules cannot: write code and judge the new. Such things are written down as orders for a builder.
// A node that is down rings no bell: that is the watch beside it (deploy/watch.sh), which restarts it.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBell, WORKER_JS, MANIFEST, BUTTON } from './bell.mjs';
import { page, esc } from './pages.mjs';

export const BRIDGE = Object.freeze({ path: '/bridge', tz: 'Europe/Berlin', ua: 'MareLiberum-bridge/1.0', rows: 24 * 14, days: 120, nights: 60, councils: 60, bells: 80, slowMs: 4000, guidance: 4000,
  duties: Object.freeze([['till', { every: 5 }, 'watches every way money comes in', 'achtet auf jeden Weg, auf dem Geld kommt'], ['lookout', { every: 60 }, 'looks at the doors as a visitor sees them', 'sieht die Türen an wie ein Besucher'], ['council', { at: ['05:43', '12:43'] }, 'six voices, one decision for the crew', 'sechs Stimmen, ein Beschluss für die Mannschaft'], ['day', { at: ['20:52'] }, 'the day in figures and the one number', 'der Tag in Zahlen und die eine Zahl'], ['night', { at: ['02:50'] }, 'checks the till, the ledgers and the dock', 'prüft Kasse, Bücher und Dock'], ['seeds', { at: ['06:37'] }, 'keeps new domains and sellers for the next build', 'hebt neue Domains und Händler für den nächsten Bau auf']]) });
const DOORS = ['/', '/deal', '/seen.json', '/llms.txt', '/openapi.json', '/brain/first.json', '/dock.json', '/dock/explore.json', '/.well-known/x402', '/search?q=weather&pageSize=1', '/how.json', '/crew.json', '/poseidon.json'];
const num = (x) => (x !== null && x !== '' && Number.isFinite(Number(x)) ? Number(x) : null), eur = (x) => Number(x || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), de = (x) => (x === null || x === undefined ? 'nicht gemessen' : Number(x).toLocaleString('de-DE'));

// the wall clock of Cologne, and the last time of day a duty had to be done
export function clockOf(msNow, tz = BRIDGE.tz) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(msNow)).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` }; }
export function dueSlot(plan, lastRun, msNow) {
  if (plan.every) return !lastRun?.at || msNow - Date.parse(lastRun.at) >= plan.every * 60e3 - 20e3 ? `every ${plan.every}` : null;
  const c = clockOf(msNow), past = plan.at.filter((t) => t <= c.hm).at(-1); if (!past) return null; const slot = `${c.day} ${past}`; return lastRun?.slot === slot ? null : slot;
}
// what is new in the till against what was known: each way counted by its own number, never less than nothing
export function incoming(was, is) {
  const out = []; if (!was) return out; const up = (k) => (is[k] !== null && was[k] !== null && is[k] > was[k] ? is[k] - was[k] : 0);
  const sales = up('sales'), usd = Math.round(up('sales_usd') * 1e6) / 1e6, toll = up('toll'), chain = up('chain'), fix = up('fix');
  if (sales) out.push({ way: 'Kasse (Karte oder x402)', n: sales, usd }); if (toll) out.push({ way: 'Zoll', n: toll, usd: Math.round(up('toll_usd') * 1e6) / 1e6 }); if (fix) out.push({ way: 'Fix-Paket', n: fix }); if (chain && !sales && !toll) out.push({ way: 'Überweisung auf der Kette (USDC)', n: chain });
  return out;
}
// what others paid, and beside it what the operator paid himself to try the till: a test of one's own is no income
export function moneyLine(t) {
  const n = t?.others ?? t?.sales ?? 0, own = t?.others === null || t?.others === undefined ? 0 : Math.max(0, (t.sales || 0) - t.others), usd = Math.max(0, (t?.sales_usd || 0) - (t?.others_usd || 0));
  return `von anderen eingenommen, ${de(n)} Zahlung${n === 1 ? '' : 'en'}${own ? ` (dazu ${own} eigene${own === 1 ? 'r Test' : ' Tests'}: ${eur(usd)} $)` : ''}`;
}
// the number that falls furthest short of its goal, in the order of the house: money first while there is a goal in money
export function oneNumber(list) { const rows = list.filter((x) => x.have !== null && x.goal > 0).map((x) => ({ ...x, short: 1 - Math.min(x.have / x.goal, 1) })).filter((x) => x.short > 0); return rows.sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0) || b.short - a.short)[0] || null; }

export function createBridge({ dir = null, look, crew = null, how = null, sea = {}, immune = null, now = () => Date.now(), rest = () => false, log = () => {}, run = runCheck, bell = null, base = 'https://mareliberum.dev', live = false } = {}) {
  if (dir) mkdirSync(dir, { recursive: true }); const file = dir ? join(dir, 'bridge.json') : null; let S = null;
  try { if (file && existsSync(file)) S = JSON.parse(readFileSync(file, 'utf8')); } catch { S = null; }
  S ||= { since: new Date(now()).toISOString(), last: {}, till: null, income: [], rows: [], councils: [], days: [], nights: [], bells: [], seeds: { joins: [], sellers: [] }, bad: {} };
  const ring = bell || createBell({ dir, sub: base, now, log }), iso = () => new Date(now()).toISOString(), save = () => { if (!file) return; try { writeFileSync(`${file}.new`, JSON.stringify(S), { mode: 0o640 }); renameSync(`${file}.new`, file); } catch (e) { log('mare_bridge', e?.message); } };
  const get = async (p) => { const t0 = now(); try { const r = await look(p), text = await r.text(); let j = null; try { j = JSON.parse(text); } catch { /* a page */ } return { status: r.status, j, text, ms: now() - t0 }; } catch (e) { return { status: 0, j: null, text: '', ms: now() - t0, error: e?.message }; } };
  async function tell(level, title, text) { S.bells = [{ t: iso(), level, title, text }, ...S.bells].slice(0, BRIDGE.bells); save(); return ring.ring().catch(() => null); }

  const duty = {
    async till() {
      const [t, s, o, v] = [await get('/treasury.json'), await get('/status.json'), await get('/open.json'), await get('/value.json')];
      const is = { sales: num(t.j?.total_count), sales_usd: num(t.j?.total_usd), others: num(t.j?.from_others?.count), others_usd: num(t.j?.from_others?.usd), chain: num(s.j?.counts?.ledger_transfers), toll: num(o.j?.money?.toll?.payments), toll_usd: num(o.j?.money?.toll?.settledUsd), fix: num(v.j?.orders?.fix?.total) };
      const fresh = incoming(S.till, is), first = !S.till; for (const k of Object.keys(is)) if (is[k] === null && S.till) is[k] = S.till[k]; S.till = { ...is, at: iso() };
      if (fresh.length) { const usd = fresh.reduce((a, x) => a + (x.usd || 0), 0), own = num(t.j?.own_payments?.count) || 0; S.income = [...fresh.map((x) => ({ t: iso(), ...x })), ...S.income].slice(0, 500); await tell('geld', '💶 Neue Zahlung im Meer', `${fresh.map((x) => `${x.n}× ${x.way}${x.usd ? ` ${eur(x.usd)} $` : ''}`).join(', ')}. Bisher insgesamt ${eur(is.sales_usd)} $${own ? ` (davon ${own} eigene Zahlung${own === 1 ? '' : 'en'})` : ''}.`); return `${fresh.length} neu, ${eur(usd)} $`; }
      return first ? 'Ausgangsstand festgehalten' : 'nichts Neues';
    },
    async lookout() {
      const at = iso(), doors = []; for (const p of DOORS) { let r = await get(p); if (r.status !== 200) { await new Promise((z) => setTimeout(z, live ? 4000 : 0)); r = await get(p); } doors.push({ p, s: r.status, ms: r.ms, r }); }
      const of = (p) => doors.find((d) => d.p === p)?.r, first = of('/brain/first.json')?.j, guide = String(of('/openapi.json')?.j?.info?.['x-guidance'] || ''), dock = of('/dock.json')?.j, ex = of('/dock/explore.json')?.j, funnel = (await get('/funnel.json')).j, deal = of('/deal')?.j, st = (await get('/status.json')).j, N = crew?.numbers?.() || null;
      const asked = Object.values(funnel?.asked || {}).reduce((a, x) => a + (Number(x) || 0), 0), helpers = Object.fromEntries(Object.entries(funnel?.assistants?.today || {}).map(([k, v]) => [k, v.uses || 0])), prev = S.rows[0], finds = [];
      for (const d of doors) if (d.s !== 200) finds.push({ level: 'rot', say: `${d.p} antwortet mit ${d.s || 'nichts'}` }); else if (d.ms > BRIDGE.slowMs) finds.push({ level: 'gelb', say: `${d.p} brauchte ${(d.ms / 1000).toFixed(1).replace('.', ',')} s` });
      if (first && first.right < first.tasks) finds.push({ level: 'gelb', say: `erste Antwort: ${first.right} von ${first.tasks} richtig`, orders: (first.misses || []).slice(0, 3).map((m) => `„${m.task}“ soll zuerst ${m.want} öffnen, öffnet ${m.first}`) });
      if (guide.length > BRIDGE.guidance) finds.push({ level: 'rot', say: `die Anleitung in /openapi.json hat ${guide.length} Zeichen (erlaubt ${BRIDGE.guidance})` });
      if (dock && dock.live_is_main === false && !dock.building) finds.push({ level: 'gelb', say: 'der laufende Stand ist nicht der neueste Code' });
      if (prev) for (const [k, v] of Object.entries(helpers)) if (v >= 20 && v >= 3 * Math.max(prev.helpers?.[k] || 0, 5) && prev.day === at.slice(0, 10)) finds.push({ level: 'grün', say: `${k} ist heute dreimal so oft da wie vor einer Stunde: ${v}` });
      const row = { t: at, day: at.slice(0, 10), doors_ok: doors.filter((d) => d.s === 200).length, doors: doors.length, slowest: doors.map((d) => [d.p, d.ms]).sort((a, b) => b[1] - a[1])[0], first: first ? [first.right, first.tasks] : null, asked, paid_usd: num(funnel?.paid_usd), checks: num(deal?.today?.checks), helpers, version: st?.version, heap_mb: num(st?.counts?.node_heap_used_mb), rss_mb: num(st?.counts?.node_rss_mb), others_at_dock: num(ex?.counts?.by_others), how: N ? { all: N.how_tos, proven: N.proven, reads: N.reads } : null, finds };
      S.rows = [row, ...S.rows].slice(0, BRIDGE.rows);
      // the bell rings when a door is shut two looks in a row, and once more when it is open again
      const red = new Set(finds.filter((x) => x.level === 'rot').map((x) => x.say)); for (const say of red) { const n = (S.bad[say] = (S.bad[say] || 0) + 1); if (n === 2) await tell('rot', '🔴 Im Meer klemmt etwas', say); } for (const say of Object.keys(S.bad)) if (!red.has(say)) { if (S.bad[say] >= 2) await tell('grün', '🟢 Läuft wieder', say.replace(/ antwortet mit .*/, '')); delete S.bad[say]; }
      return `${row.doors_ok} von ${row.doors} Türen offen${finds.length ? `, ${finds.length} Befunde` : ''}`;
    },
    async council() {
      const r = S.rows[0] || {}, day = S.rows.slice(0, 24), N = crew?.numbers?.() || {}, imp = crew?.improvements?.() || [], gap = {}; for (const i of imp) if (i.act) { const g = (gap[i.act] ||= []); g.push(i.gap); }
      const mean = Object.entries(gap).map(([k, g]) => [k, g.reduce((a, b) => a + b, 0) / g.length]).sort((a, b) => b[1] - a[1]), WORK = { skills: 'Skills tauchen', images: 'Bilder mit Prompt sammeln', tasks: 'Aufgaben ausführen', frontier: 'Durchbrüche mit Code holen', check: 'nachprüfen', needs: 'offene Fragen beantworten' };
      const act = (N.failed_pct ?? 0) > 3 || ((N.how_tos || 0) > 40 && (N.proven_pct ?? 100) < 70) ? 'check' : mean[0]?.[1] > 0 ? mean[0][0] : null, why = act === 'check' ? `${N.proven_pct} % bewährt, ${N.failed_pct} % ausgefallen: erst muss stimmen, was da ist` : act ? `dort fehlt am meisten: im Schnitt noch ${Math.round(100 * mean[0][1])} % bis zum Ziel` : 'alle Ziele der Mannschaft sind erreicht';
      if (act) crew?.focus?.({ act, why, since: iso() }); const im = immune ? await immune.status().catch(() => null) : null, done = imp.filter((i) => i.done).length;
      const voices = [['Architektin', r.slowest ? `Langsamste Tür: ${r.slowest[0]} mit ${de(r.slowest[1])} ms. Speicher des Knotens ${de(r.rss_mb)} MB.` : 'Noch keine Messung.'], ['Agent', r.first ? `Die erste Antwort stimmt bei ${r.first[0]} von ${r.first[1]} Aufgaben. ${de(N.reads)} Anleitungen wurden draußen geöffnet.` : 'Die erste Antwort ist nicht gemessen.'], ['Ökonom', `${de(r.asked)} Anfragen an bezahlten Türen heute, bezahlt ${eur(r.paid_usd)} $.`], ['Wächterin', `${day.filter((x) => x.finds?.some((f) => f.level === 'rot')).length} von ${day.length} Rundgängen mit einer geschlossenen Tür. Immunsystem: ${im?.mode || 'nicht gemessen'}.`], ['Messerin', `${de(N.how_tos)} Anleitungen, ${de(N.proven)} davon nachgeprüft (${de(N.proven_pct)} %), ${de(N.confirmed_by_others)} von Fremden bestätigt.`], ['Evolutionärin', `${done} von ${imp.length} Verbesserungen erreicht, ${de(N.jobs_settled)} Aufträge geprüft und bezahlt.`]];
      const orders = [...(r.finds || []).flatMap((f) => f.orders || []), ...(r.finds || []).filter((f) => f.level !== 'grün' && !f.orders).map((f) => f.say), ...imp.filter((i) => !i.act && !i.done).map((i) => `Verbesserung ${i.id}: ${i.de}`)].slice(0, 3);
      S.councils = [{ t: iso(), decision: act ? `Vorrang für: ${WORK[act]}` : 'Kurs halten', why, voices, orders }, ...S.councils].slice(0, BRIDGE.councils); return act ? `Vorrang für ${WORK[act]}` : 'Kurs halten';
    },
    async day() {
      const [d, stuck, first, t] = [(await get('/day.json')).j, (await get('/api/stuck/today')).j, (await get('/brain/first.json')).j, (await get('/treasury.json')).j], N = crew?.numbers?.() || {}, f = (await get('/funnel.json')).j, c = clockOf(now()), revenue = num(d?.paid?.paid_usdc) === null ? null : num(d.paid.paid_usdc) + (num(d?.paid?.paid_eur) || 0);
      const one = oneNumber([{ name: 'Umsatz gegen das Tagestempo', unit: '€', have: revenue, goal: num(d?.lost?.target_eur) || 0, first: true }, { name: 'Anleitungen, die Fremde bestätigt haben', have: num(N.confirmed_by_others), goal: 10 }, { name: 'bewährte Anleitungen', have: num(N.proven), goal: 1000 }, { name: 'neue Schlüssel mit erster Zahlung', have: num(d?.keys?.first_payment), goal: 1 }]);
      const top = Object.entries(f?.asked || {}).sort((a, b) => b[1] - a[1])[0], left = num(d?.lost?.days_left), change = !one ? 'Keine: alle Ziele des Tages sind erreicht.' : one.first ? (left !== null && left <= 5 ? 'Keine neuen Kleinprodukte mehr, nur noch Bindung: wer schon gekauft hat, bekommt den nächsten Schritt genannt.' : top ? `An der Tür „${top[0]}“ wurde ${de(top[1])}-mal gefragt und ${f?.paid?.[top[0]] ? `${de(f.paid[top[0]])}-mal` : 'nie'} bezahlt: dort eine Probe statt eines Rabatts zeigen.` : 'Heute hat niemand an einer bezahlten Tür gefragt: erst muss das Angebot dort stehen, wo Agenten hinsehen.') : 'Die Mannschaft arbeitet zuerst daran.';
      const row = { day: c.day, t: iso(), keys: num(d?.keys?.opened), first_payments: num(d?.keys?.first_payment), sessions: num(d?.calls?.working_sessions), orders: num(d?.paid?.orders_paid), revenue, total_usd: num(t?.total_usd), stuck: num(stuck?.agents_stuck), first: first ? [first.right, first.tasks] : null, how: num(N.how_tos), proven: num(N.proven), reads: num(N.reads), one, change };
      S.days = [row, ...S.days.filter((x) => x.day !== c.day)].slice(0, BRIDGE.days); await tell('tag', '🌊 Das Meer heute', `Umsatz ${revenue === null ? 'nicht gemessen' : `${eur(revenue)} €`}, ${de(N.how_tos)} Anleitungen (${de(N.proven)} bewährt).${one ? ` Es fehlt am meisten: ${one.name}.` : ''}`); return one ? one.name : 'alles erreicht';
    },
    async night() {
      const a = await run(['--strict']), b = live ? await run(['--strict', '--live', base]) : null, dock = (await get('/dock.json')).j, pool = crew ? (await crew.bank.pearlCheck()).holds : null, book = (await get('/perlen.json')).j?.ledger?.holds ?? null;
      const red = [...a.red.map((x) => `Probe: ${x}`), ...(b?.red || []).map((x) => `live: ${x}`), ...(dock && dock.live_is_main === false ? ['Dock: der laufende Stand ist nicht der neueste Code'] : []), ...(pool === false ? ['das Buch der Mannschaft stimmt nicht'] : []), ...(book === false ? ['das Perlenbuch stimmt nicht'] : [])];
      S.nights = [{ t: iso(), held: a.held, live: b?.held ?? null, red, note: a.note || b?.note || undefined, books: { pool, sea: book } }, ...S.nights].slice(0, BRIDGE.nights); const was = S.nights[1]?.red || []; if (red.some((x) => !was.includes(x))) await tell('rot', '🔴 Die Nachtprüfung hat etwas gefunden', `${red.length} rot, zuerst: ${red[0]}`); return red.length ? `${red.length} rot` : 'Kasse steht';
    },
    async seeds() {
      const d = await sea.dump?.().catch(() => null); if (!d) return 'nicht gemessen'; const host = (h) => typeof h === 'string' && h.length <= 100 && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(h), add = (k, list, max) => { const s = new Set(S.seeds[k]), n = s.size; for (const h of Array.isArray(list) ? list : []) if (host(h)) s.add(h); S.seeds[k] = [...s].slice(-max); return s.size - n; };
      const j = add('joins', d.joins, 5000), m = add('sellers', d.sellers, 40_000);
      let n = 0; if (dir) { const f = join(dir, 'record'); mkdirSync(f, { recursive: true }); const by = {}; for (const e of [...(Array.isArray(d.flow) ? d.flow : [])].reverse()) if (typeof e?.id === 'string' && /^\d{4}-\d{2}-/.test(String(e.t))) (by[e.t.slice(0, 7)] ||= []).push(e); for (const [mon, list] of Object.entries(by)) { const p = join(f, `${mon}.ndjson`), known = new Set(existsSync(p) ? readFileSync(p, 'utf8').split('\n').map((l) => /"id":"([^"]+)"/.exec(l)?.[1]).filter(Boolean) : []), add = list.filter((e) => !known.has(e.id)); if (add.length) appendFileSync(p, `${add.map((e) => JSON.stringify(e)).join('\n')}\n`); n += add.length; } const c = (await get('/census')).j; if (c?.today) writeFileSync(join(f, `census-${iso().slice(0, 10)}.json`), JSON.stringify(c.today)); }
      return `${j} neue Domains, ${m} neue Händler, ${n} Zeilen im Logbuch`;
    },
  };
  let busy = false;
  // one look a minute: the duty that waited longest goes, one after another, never two at once
  async function beat(only = null) {
    if (busy || rest()) return null; busy = true;
    try { for (const [id, plan] of BRIDGE.duties) { if (only && id !== only) continue; const slot = only ? 'asked' : dueSlot(plan, S.last[id], now()); if (!slot) continue; const t0 = now(); let said; try { said = await duty[id](); } catch (e) { said = `abgebrochen: ${String(e?.message || e).slice(0, 120)}`; log('mare_bridge', `${id}: ${e?.message}`); } S.last[id] = { at: iso(), slot: only ? S.last[id]?.slot : slot, said, ms: now() - t0 }; save(); return { id, said }; } return null; } finally { busy = false; }
  }
  const book = () => BRIDGE.duties.map(([id, plan, en, deu]) => ({ id, does: en, does_de: deu, when: plan.every ? `every ${plan.every} min` : plan.at.join(' and '), every_min: plan.every || (plan.at.length > 1 ? 720 : 1440), last: S.last[id]?.at || null, said: S.last[id]?.said, took_ms: S.last[id]?.ms }));
  let iv = null, t0 = null;
  // (since 3.255) the domains that joined, those since the morning too: a build at another hour reads whoever came a minute ago
  const joinsNow = async () => { const l = await (async () => sea.joins?.())().catch(() => null); return [...new Set([...S.seeds.joins, ...(Array.isArray(l) ? l : []).filter((h) => typeof h === 'string' && h.length <= 100 && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(h))])].slice(-5000); };
  return { beat, book, S, joinsNow, bell: ring, state: () => ({ what: 'The bridge: what watches over the sea, done by the node itself with rules and numbers, no language model', at: iso(), since: S.since, resting: rest() || undefined, duties: book(), till: S.till, income: S.income.slice(0, 30), lookout: S.rows[0] || null, council: S.councils[0] || null, day: S.days[0] || null, night: S.nights[0] || null, bells: S.bells.slice(0, 20), phones: ring.phones() }), start({ first = 50 } = {}) { const go = () => beat().catch((e) => log('mare_bridge', e?.message)); t0 = setTimeout(() => { go(); iv = setInterval(go, 60_000); iv.unref?.(); }, first * 1000); t0.unref?.(); }, stop() { clearTimeout(t0); if (iv) clearInterval(iv); save(); } };
}
// the self-check runs beside the node, small, with none of the node's secrets in its surroundings, and is ended after ten minutes
export function runCheck(args, { root = join(dirname(fileURLToPath(import.meta.url)), '..'), ms = 600_000 } = {}) {
  const tool = join(root, 'tools', 'selfcheck.mjs'); if (!existsSync(tool)) return Promise.resolve({ held: null, red: [], note: 'die Prüfung liegt nicht auf diesem Knoten' });
  return new Promise((done) => { let out = ''; const p = spawn(process.execPath, ['--max-old-space-size=384', tool, ...args], { cwd: root, env: { PATH: process.env.PATH || '', HOME: '/tmp', TMPDIR: process.env.TMPDIR || '/tmp', NODE_NO_WARNINGS: '1' }, stdio: ['ignore', 'pipe', 'ignore'] }), t = setTimeout(() => p.kill('SIGKILL'), ms); p.stdout.on('data', (b) => { if (out.length < 200_000) out += b; }); p.on('error', (e) => { clearTimeout(t); done({ held: null, red: [], note: e.message }); }); p.on('close', () => { clearTimeout(t); const held = Number(/(\d+) checks held/.exec(out)?.[1]), red = [...out.matchAll(/^\s*FAIL (.+)$/gm)].map((m) => m[1].slice(0, 160)); done({ held: Number.isFinite(held) ? held : null, red, note: Number.isFinite(held) ? undefined : 'die Prüfung kam nicht zu Ende' }); }); });
}

// ------------------------------------------------------------------ the page (German: it is for the one who runs the sea) and the doors
export function bridgePage(base, s, orders = []) {
  const r = s.lookout, w = (t) => (t ? new Intl.DateTimeFormat('de-DE', { timeZone: BRIDGE.tz, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(t)) : '–'), red = (r?.finds || []).filter((f) => f.level === 'rot'), light = !r ? '⚪ Der erste Rundgang läuft gleich.' : red.length ? `🔴 ${red.length} Tür${red.length === 1 ? '' : 'en'} klemmt` : '🟢 Alles läuft', d = s.day, c = s.council, n = s.night;
  const body = `<h1 style="font-size:clamp(2rem,15vw,6rem)">Die Brücke</h1><p class="pulse" style="font-size:1.25rem">${light}</p><p>Was früher Claude-Aufgaben erledigt haben, erledigt das Meer hier selbst, auf dem eigenen Server.</p>${BUTTON}<p class="muted"><small>Für die Klingel merkt sich das Meer nur die Adresse, unter der der Push-Dienst dieses Gerät erreicht. Schaltest du die Benachrichtigungen aus, wird sie gelöscht.</small></p>
<div class="grid"><div class="box"><h3>${eur(s.till?.others_usd ?? s.till?.sales_usd)} $</h3><p>${moneyLine(s.till)}</p></div><div class="box"><h3>${r ? `${r.doors_ok} / ${r.doors}` : '–'}</h3><p>Türen offen, zuletzt ${esc(w(r?.t))}</p></div><div class="box"><h3>${r?.first ? `${r.first[0]} / ${r.first[1]}` : '–'}</h3><p>erste Antworten richtig</p></div><div class="box"><h3>${de(r?.how?.all)}</h3><p>Anleitungen, ${de(r?.how?.proven)} nachgeprüft · <a href="/de/crew">die Mannschaft</a></p></div></div>
${(r?.finds || []).length ? `<h2>Befunde</h2><ul>${r.finds.map((f) => `<li>${f.level === 'rot' ? '🔴' : f.level === 'gelb' ? '🟡' : '🟢'} ${esc(f.say)}</li>`).join('')}</ul>` : ''}
${c ? `<h2>Der Rat, ${esc(w(c.t))}</h2><p><b>${esc(c.decision)}</b>, denn ${esc(c.why)}.</p><table><tbody>${c.voices.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>${c.orders.length ? `<p>Wartet auf einen Bau:</p><ul>${c.orders.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}` : ''}
${d ? `<h2>Der Tag, ${esc(d.day)}</h2><table><tbody>${[['Umsatz', d.revenue === null ? 'nicht gemessen' : `${eur(d.revenue)} €`], ['Neue Schlüssel', de(d.keys)], ['Arbeitssitzungen', de(d.sessions)], ['Agenten am freien Limit', de(d.stuck)], ['Anleitungen, draußen geöffnet', de(d.reads)]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>${d.one ? `<p><b>Die eine Zahl:</b> ${esc(d.one.name)}, ${de(d.one.have)} von ${de(d.one.goal)}${d.one.unit ? ` ${esc(d.one.unit)}` : ''}.</p>` : ''}<p><b>Die eine Änderung:</b> ${esc(d.change)}</p>` : ''}
${n ? `<h2>Die Nachtprüfung, ${esc(w(n.t))}</h2><p>${n.red.length ? `🔴 ${n.red.length} rot: ${esc(n.red.join('; '))}` : `🟢 Kasse steht: ${de(n.held)} Prüfungen gehalten${n.live !== null ? `, live ${de(n.live)}` : ''}`}${n.note ? ` (${esc(n.note)})` : ''}</p>` : ''}
${s.income.length ? `<h2>Eingänge</h2><table><tbody>${s.income.map((x) => `<tr><td>${esc(w(x.t))}</td><td>${x.n}× ${esc(x.way)}</td><td>${x.usd ? `${eur(x.usd)} $` : ''}</td></tr>`).join('')}</tbody></table>` : ''}
<h2>Was hier von selbst läuft</h2><table><thead><tr><th>Aufgabe</th><th>Wann</th><th>Zuletzt</th></tr></thead><tbody>${s.duties.map((x) => `<tr><td>${esc(x.does_de)}</td><td>${esc(x.when.replace('every', 'alle').replace(' min', ' Min.').replace(' and ', ' und '))}</td><td>${esc(w(x.last))}<br><small class="muted">${esc(x.said || '')}</small></td></tr>`).join('')}</tbody></table>
${s.bells.length ? `<h2>Gemeldet</h2><table><tbody>${s.bells.slice(0, 10).map((b) => `<tr><td>${esc(w(b.t))}</td><td><b>${esc(b.title)}</b><br>${esc(b.text)}</td></tr>`).join('')}</tbody></table>` : ''}<p class="muted"><small>Als Daten: <a href="/bridge.json">/bridge.json</a>. Zeiten in Köln. Regeln und Zahlen, kein Sprachmodell.</small></p>`;
  return page(base, BRIDGE.path, 'Die Brücke · Mare Liberum', 'Was über das Meer wacht, live vom eigenen Server.', body, undefined, undefined, { lang: 'de', robots: 'noindex' }).replace('</head>', '<link rel="manifest" href="/bridge/bell.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Brücke"></head>');
}
export async function bridgeAnswer(path, { bridge, base = '', method = 'GET', accept = '', body = async () => ({}) } = {}) {
  if (path !== BRIDGE.path && path !== `${BRIDGE.path}.json` && !path.startsWith(`${BRIDGE.path}/`)) return null;
  const send = (s, type, status = 200, cache = 'no-store') => new Response(method === 'HEAD' ? null : s, { status, headers: { 'content-type': type, 'cache-control': cache, 'access-control-allow-origin': '*' } }), json = (o, st = 200) => send(`${JSON.stringify(o, null, 1)}\n`, 'application/json; charset=utf-8', st);
  if (!bridge) return json({ error: { code: 'UNAVAILABLE', message: 'the bridge rests on this node' } }, 503);
  if (path === '/bridge/bell' && method === 'POST') { const a = await body().catch(() => null), r = bridge.bell.add(a?.endpoint); return json(r, r.ok ? 200 : 400); }
  if (method !== 'GET' && method !== 'HEAD') return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET this address' } }, 405);
  if (path === '/bridge/bell.js') return send(WORKER_JS, 'text/javascript; charset=utf-8', 200, 'public, max-age=3600');
  if (path === '/bridge/bell.webmanifest') return send(MANIFEST, 'application/manifest+json; charset=utf-8', 200, 'public, max-age=3600');
  if (path === '/bridge/bell.json') return json({ key: bridge.bell.key(), last: bridge.S.bells.slice(0, 5) });
  if (path === '/bridge/seeds.txt' || path === '/bridge/sellers.txt') return send(`${(path.includes('sellers') || !bridge.joinsNow ? bridge.S.seeds[path.includes('sellers') ? 'sellers' : 'joins'] : await bridge.joinsNow()).join('\n')}\n`, 'text/plain; charset=utf-8', 200, 'public, max-age=600');
  if (path === `${BRIDGE.path}.json` || (path === BRIDGE.path && !/text\/html/.test(accept))) return json(bridge.state());
  return path === BRIDGE.path ? send(bridgePage(base, bridge.state()), 'text/html; charset=utf-8') : json({ error: { code: 'NOT_FOUND', message: 'nothing here' } }, 404);
}
