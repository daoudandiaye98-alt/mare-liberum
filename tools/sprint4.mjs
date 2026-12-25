#!/usr/bin/env node
// Mare Liberum · the files of the order OMEGA IV (since 3.263, §8): one for each lane, out of what the live sea says and what was measured beside it. Nothing here is a forecast.
//   node tools/sprint4.mjs            reads the live sea and docs/omega4/notes.json, writes baseline.json (once; --baseline makes it anew), channel-board.json, worklink-experiment.json and sprint.md
//   node tools/sprint4.mjs --check    asks nobody: ends red when sprint.md is not the page of these files
// load-evidence.json is written by tools/omega-load.mjs and only read here. What was not read is null. Own calls are named and never counted as use.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { dirname, join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), at = (p) => join(ROOT, 'docs/omega4', p), num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null), GOAL = 100_000;
const read = (p) => { try { return JSON.parse(readFileSync(at(p), 'utf8')); } catch { return null; } }, day = (t) => new Date(t).toISOString().slice(0, 10);
export function left(now, sessions) { const berlin = new Date(now).toLocaleString('sv-SE', { timeZone: 'Europe/Berlin' }), s = 86_400 - berlin.slice(11).split(':').reduce((a, x) => a * 60 + Number(x), 0), r = num(sessions) === null ? null : Math.max(0, GOAL - sessions); return { goal: GOAL, reached: num(sessions), remaining: r, seconds_to_midnight_berlin: s, needed_per_second: r === null || s <= 0 ? null : Math.round((r / s) * 100) / 100 }; }
export const PATHS = (p) => String(p).split('?')[0].replace(/^\/(e|site|entry|repos|brain|read|r|index|ways|atlas|buy|mcp-servers)\/.*/, '/$1/…');
// the pages assistants opened for people, over the days that are kept: a page opened for a person, no agent and no session
export function opened(days, name = 'ChatGPT') { const seen = new Set(), n = {}; for (const d of days) for (const s of d?.sightings || []) if (s.name === name && !seen.has(s.id)) { seen.add(s.id); const p = PATHS(s.path); n[p] = (n[p] || 0) + 1; } const l = Object.entries(n).sort((a, b) => b[1] - a[1]); return { of: seen.size, pages: l.slice(0, 20).map(([path, k]) => ({ path, opened: k, share: Math.round((k / seen.size) * 1000) / 1000 })) }; }
const de = (v) => (num(v) === null ? 'nicht gemessen' : v.toLocaleString('de-DE')), cell = (s) => String(s ?? '').replace(/\|/g, '\\|');
export function pageOf({ base, board, link, load, notes }) {
  const b = base, c = board, w = c?.board?.working_sessions_of_others, T = c?.board?.tasks, A = c?.board?.answers?.agents;
  return `# OMEGA IV · Sprintbericht

Erzeugt von \`tools/sprint4.mjs\` am ${c.at.slice(0, 16).replace('T', ' ')} UTC, Fassung ${c.version || 'nicht gelesen'}. Was nicht gelesen wurde, steht als „nicht gemessen“. Eigene Aufrufe zählen nirgends mit.

## Das Ziel
| | |
|---|---|
| Echte fremde Arbeitssitzungen heute | ${de(c.goal.reached)}${c.own_taken_off ? ` (${de(c.own_taken_off)} eigene abgezogen)` : ''} |
| Ziel am Tag | ${de(c.goal.goal)} |
| gestern | ${de(c.yesterday)} |
| bester Tag | ${c.best ? `${de(c.best.sessions)} am ${c.best.day}` : 'nicht gemessen'} |
| dafür nötig bis Mitternacht in Berlin | ${c.goal.needed_per_second === null ? 'nicht gemessen' : `${c.goal.needed_per_second.toLocaleString('de-DE')} Sitzungen in der Sekunde`} |

${cell(notes.on_the_goal)}

## Wer gestern kam (${b.yesterday.day})
| Art | Anfragen |
|---|---|
${Object.entries(b.yesterday.kinds || {}).sort((x, y) => y[1] - x[1]).map(([k, v]) => `| ${notes.kinds[k] || k} | ${de(v)} |`).join('\n')}

## Was Assistenten für Menschen öffneten (${b.opened_by_assistants.days} Tage, ${de(b.opened_by_assistants.of)} Öffnungen durch ChatGPT)
| Seite | Öffnungen | Anteil |
|---|---|---|
${b.opened_by_assistants.pages.slice(0, 10).map((p) => `| \`${p.path}\` | ${de(p.opened)} | ${(p.share * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} % |`).join('\n')}

## Die Lecks und was dagegen gebaut ist
| Leck | gemessen | gebaut | woran man es sieht |
|---|---|---|---|
${notes.leaks.map((l) => `| ${cell(l.leak)} | ${cell(l.measured)} | ${cell(l.built)} | ${cell(l.seen_by)} |`).join('\n')}

## Heute auf der Tafel
| | |
|---|---|
| Sitzungen, nach UTC und nach Berliner Uhr | ${de(w?.today_utc)} und ${de(w?.today_berlin)} |
| Aufgaben, davon mit brauchbarer Antwort | ${T ? `${de(T.today)}, ${de(T.usable)}` : 'nicht gemessen'} |
| Antworten an Agenten, 95 von 100 da in | ${A ? `${de(A.answers)}, ${typeof A.p95_within_ms === 'number' ? `${de(A.p95_within_ms)} ms` : cell(A.p95_within_ms)}` : 'nicht gemessen'} |
| Fragen fremder Leute, nie vorher gestellt | ${notes.blind ? `${de(notes.blind.right)} richtig, ${de(notes.blind.wrong)} falsch, ${de(notes.blind.open)} offen von ${de(notes.blind.asked)} (${notes.blind.version})` : 'nicht gemessen'} |
| Zahlungen von anderen | ${de(c?.board?.money?.sales_to_others_in_total ?? c.sales_to_others)} |

## Weitergegebene Ergebnisse (Versuch)
${link.state === 'live' ? `Heute ${de(link.today?.made)} gemacht, ${de(link.today?.opened)} geöffnet, ${de(link.today?.sessions)} Sitzungen daraus. K = ${link.K === null ? 'noch nicht messbar' : link.K}.` : 'Noch nicht live.'} ${cell(link.rule_de)}

## Last
${load ? `${cell(load.says_de)}` : 'Noch nicht gemessen.'}

## Was im Weg steht
${notes.blockers.map((x) => `- ${x}`).join('\n')}

## Was nur Daouda entscheiden kann
${notes.owner.map((x) => `- ${x}`).join('\n')}

Nächster Schritt: ${notes.next}
`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const notes = read('notes.json'), load = read('load-evidence.json');
  if (process.argv.includes('--check')) { const ok = existsSync(at('sprint.md')) && readFileSync(at('sprint.md'), 'utf8') === pageOf({ base: read('baseline.json'), board: read('channel-board.json'), link: read('worklink-experiment.json'), load, notes }); console.log(ok ? 'the page is the page of its files' : 'the page is not the page of its files'); process.exit(ok ? 0 : 1); }
  const get = async (p) => { try { const r = await fetch(`https://mareliberum.dev${p}`, { headers: { 'user-agent': 'MareLiberum-session/1.0', accept: 'application/json' }, signal: AbortSignal.timeout(25_000) }); return r.ok ? await r.json() : null; } catch { return null; } };
  const now = new Date().toISOString(), y = day(Date.parse(now) - 864e5), [health, sessions, adoption, brd, open, missing] = await Promise.all(['/health', '/sessions.json', '/adoption.json', '/board.json', '/open.json', '/missing.json'].map(get)); let commit = null; try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* no repository */ }
  const board = brd?.schema ? brd : null, version = health?.version || sessions?.version || null, head = { at: now, version, commit, test_or_live: 'live', origin: 'read by the operator from the public pages of the node; own calls carry the name MareLiberum-session and are counted nowhere' };
  if (!existsSync(at('baseline.json')) || process.argv.includes('--baseline')) {
    const days = []; for (let i = 0; i < 15; i++) days.push(await get(`/census?day=${day(Date.parse(now) - i * 864e5)}`)); const Y = days[1];
    writeFileSync(at('baseline.json'), `${JSON.stringify({ schema: 'mare.omega4.baseline/1', ...head, observed_denominators: { census_days: days.filter(Boolean).length }, outcome: 'who came before anything of OMEGA IV was live', yesterday: { day: y, kinds: Y?.kinds || null, most_read: (Y?.reads || []).slice(0, 20) }, opened_by_assistants: { days: days.filter(Boolean).length, ...opened(days.filter(Boolean)) }, sessions_by_day: sessions?.days || null, chain: adoption?.steps?.map(({ step, today, last_7_days }) => ({ step, today, last_7_days })) || null, why_they_stop: adoption?.where_they_stop?.why ? Object.fromEntries(Object.entries(adoption.where_they_stop.why).map(([k, v]) => [k, v.last_7_days])) : null, asked_for_and_not_there: (missing?.yesterday || []).slice(0, 12), own_tests_counted_by_mistake: notes.own_tests, error_class: null, reproducibility: 'node tools/sprint4.mjs --baseline (the numbers of the day move)', remaining_blockers: [], next_executable_action: notes.next }, null, 1)}\n`);
  }
  const fam = {}, doors = {}; for (const d of (open?.work?.days || []).slice(-7)) { for (const [k, v] of Object.entries(d.families || {})) fam[k] = (fam[k] || 0) + v; for (const [k, v] of Object.entries(d.doors || {})) doors[k] = (doors[k] || 0) + v; }
  const channel = { schema: 'mare.omega4.channels/1', ...head, goal: left(now, num(sessions?.today) === null ? null : sessions.today - (notes.own_by_mistake?.day === day(now) ? notes.own_by_mistake.sessions : 0)), own_taken_off: notes.own_by_mistake?.day === day(now) ? notes.own_by_mistake.sessions : 0, yesterday: num(sessions?.yesterday), best: sessions?.best || null, last_7_days: { by_program: fam, by_door: doors, by_channel_named: (adoption?.channels?.rows || []).map((r) => ({ channel: r.channel, sessions: r.sessions })), not_named: num(adoption?.channels?.not_named) }, sales_to_others: num(open?.money?.till?.fromOthers), board, observed_denominators: { sessions_7_days: num(adoption?.steps?.find((s) => s.step === 'first_call')?.last_7_days), programs_7_days: num(adoption?.steps?.find((s) => s.step === 'install')?.last_7_days) }, outcome: board ? 'the board is live' : 'the board is built and not live yet', error_class: null, reproducibility: 'node tools/sprint4.mjs', remaining_blockers: notes.blockers, next_executable_action: notes.next };
  const L = board?.work_links || null, made = L?.made_today ?? null, link = { schema: 'mare.omega4.worklink/1', ...head, state: L ? 'live' : 'built', today: L ? { made, opened: L.opened_today, sessions: L.sessions_that_came_by_one } : null, K: null, K_is: 'new callers that came by a link, divided by the callers that made one, over fourteen days; reckoned only from ten makers on', rule_de: 'Nach 14 Tagen ohne eine Sitzung über einen Link wird nichts dazugebaut.', observed_denominators: { makers: made }, outcome: L ? 'counted from the first day' : 'nothing to observe before it is live', error_class: null, reproducibility: 'node tools/worklink-proof.mjs; curl -s https://mareliberum.dev/w', remaining_blockers: [], next_executable_action: 'look again after fourteen days' };
  writeFileSync(at('channel-board.json'), `${JSON.stringify(channel, null, 1)}\n`); writeFileSync(at('worklink-experiment.json'), `${JSON.stringify(link, null, 1)}\n`); writeFileSync(at('sprint.md'), pageOf({ base: read('baseline.json'), board: channel, link, load, notes })); console.log(`${channel.goal.reached} sessions of others today, ${version}; written: channel-board.json, worklink-experiment.json, sprint.md`);
}
