#!/usr/bin/env node
// Mare Liberum · proof of the two boards of the order (since 3.259): tools/omega-status.mjs (the 27 organs) and tools/omega2-status.mjs (§12.2, ten dimensions).
// They are what a reader believes without asking further, so this holds what they may not do: be older than their lists, call an own purchase foreign, turn silence into a zero, or say "erreicht" beside a number that says no.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { proof, finish, ROOT } from './omega-kit.mjs';
const { boardOf, channelsOf, pageOf, wrongOf, STATES } = await import('./omega2-status.mjs');
const run = (f) => spawnSync(process.execPath, [join(ROOT, 'tools', f), '--check'], { encoding: 'utf8' });
const day = (i, sessions) => ({ day: `2026-12-${String(i).padStart(2, '0')}`, recorded: true, sessions });
const live = (o = {}) => ({ open: { at: '2026-12-24T10:00:00.000Z', version: '9.9.9', work: { yesterday: 20, days: [...Array.from({ length: 6 }, (_, i) => day(12 + i, 40)), ...Array.from({ length: 6 }, (_, i) => day(18 + i, 20)), day(24, 5000)] }, costs: [{ eurPerMonth: 10.1 }] }, adoption: { steps: [{ step: 'install', last_7_days: 100 }, { step: 'first_call', last_7_days: 50 }, { step: 'first_benefit', last_7_days: 1 }, { step: 'return', last_7_days: 10 }], runs: { yesterday: { on_credit: { principals: 0 } } }, invitations: { residents_who_came_through_one: 0 } }, uptime: { since: '2026-12-23T00:00:00Z', windows: [{ availability_pct: 100 }] }, treasury: { from_others: { count: 0, usd: 0 }, own_payments: { count: 1, usd: 0.99 }, total_usd: 0.99, credits: { by_agents: { count: 1, open_usd: 24 } } }, pearls: { circulating: 0, ledger: { holds: true, chain: true } }, organs: [{ id: 'OMEGA-01', state: 'already_proven' }, { id: 'OMEGA-02', state: 'missing' }, { id: 'X-P0A', state: 'already_proven' }], blind: [{ set: 1, node: '9.9.8', where: 'live', right: 1, wrong: 1, open: 38, p50_ms: 5 }, { set: 1, node: '9.9.9', where: 'live', right: 30, wrong: 4, open: 6, p50_ms: 500 }, { set: 1, node: 'work', where: 'own machine', right: 40, wrong: 0, open: 0, p50_ms: 1 }], channels: [{ name: 'a', state: 'live' }, { name: 'b', state: 'gesendet' }], ...o });
const at = (l, id) => l.find((r) => r.id === id);

await proof('both pages in the repository are the pages of their lists, and every file they name exists', () => {
  for (const f of ['omega-status.mjs', 'omega2-status.mjs']) { const r = run(f); assert.equal(r.status, 0, `${f}: ${r.stdout}${r.stderr}`); }
  const d = JSON.parse(readFileSync(join(ROOT, 'docs/omega2/status.json'), 'utf8')); assert.equal(d.rows.length, 10); assert.ok(d.rows.every((r) => STATES.includes(r.state) && r.evidence.length)); assert.deepEqual(d.rows.map((r) => r.id), ['organs', 'quality', 'sessions', 'agents', 'growth', 'payments', 'money', 'ledger', 'load', 'channels']);
});
await proof('a purchase of the operator is no foreign payment, and nothing foreign means zero and not reached', () => {
  const l = boardOf(live()); assert.equal(at(l, 'payments').state, 'Abstand'); assert.equal(at(l, 'payments').values.foreign_payments, 0); assert.match(at(l, 'payments').today, /^0 fremde Zahlungen, .*eine eigene Probe über 0,99 USD zählt nicht$/); assert.equal(at(l, 'money').values.foreign_usd, 0); assert.match(at(l, 'money').today, /Umsatz 0,00 USD, Kosten 10,10 EUR/);
  const paid = boardOf(live({ treasury: { ...live().treasury, from_others: { count: 2, usd: 38 } } })); assert.equal(at(paid, 'payments').state, 'erreicht'); assert.equal(at(paid, 'money').state, 'Abstand');
});
await proof('a source that did not answer makes its line unknown, never a zero', () => {
  const l = boardOf(live({ open: null, adoption: null, treasury: null, pearls: null })); for (const id of ['sessions', 'agents', 'growth', 'payments', 'money', 'ledger']) { assert.equal(at(l, id).state, 'unknown', id); assert.match(at(l, id).today, /antwortete nicht/, id); assert.ok(!/\d/.test(at(l, id).today), id); }
  assert.equal(at(boardOf(live({ pearls: null })), 'ledger').state, 'unknown'); assert.equal(at(boardOf(live()), 'load').state, 'unknown');
});
await proof('sessions are the last full day, growth is equal spans side by side, and the day that is still running is in neither', () => {
  const l = boardOf(live()), s = at(l, 'sessions'), g = at(l, 'growth'); assert.equal(s.values.yesterday, 20); assert.equal(s.values.last_7_days, 160); assert.equal(g.values.growth_factor, 0.5); assert.equal(g.values.over_days, 6); assert.equal(g.state, 'Abstand'); assert.equal(g.values.return_share_pct, 20);
});
await proof('quality is the newest live node alone: no older run, no run on a machine of its own', () => {
  const q = at(boardOf(live()), 'quality'); assert.deepEqual(q.values, { node: '9.9.9', asked: 40, right: 30, wrong: 4, p50_ms: 500 }); assert.equal(q.state, 'Abstand');
});
await proof('pearls that are out, a book that does not hold or an open P0 take "erreicht" away from the line of the ledger', () => {
  assert.equal(at(boardOf(live()), 'ledger').state, 'erreicht'); const st = (o) => at(boardOf(live(o)), 'ledger').state;
  assert.equal(st({ pearls: { circulating: 3, ledger: { holds: true, chain: true } } }), 'Abstand'); assert.equal(st({ pearls: { circulating: 0, ledger: { holds: false, chain: true } } }), 'Abstand'); assert.equal(st({ organs: [{ id: 'X-P0A', state: 'partial' }] }), 'Abstand');
});
await proof('a board that says more than its number is refused: a reached goal beside a small number, a blocked line without a name, a missing file, a state of its own', () => {
  const d = { at: '2026-12-24T10:00:00Z', version: '9.9.9', rows: boardOf(live()) }; assert.deepEqual(wrongOf(d), []); const bad = (id, o) => wrongOf({ ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, ...o } : r)) }).join(' ');
  for (const id of ['money', 'payments', 'sessions', 'organs', 'growth', 'channels']) assert.match(bad(id, { state: 'erreicht' }), new RegExp(`${id}: called reached`), id);
  assert.match(bad('channels', { blocker: null }), /blocked without a name/); assert.match(bad('load', { evidence: ['artifacts/none.json'] }), /does not exist/); assert.match(bad('load', { state: 'fast fertig' }), /no such state/); assert.match(wrongOf({ ...d, rows: d.rows.slice(1) }).join(' '), /9 of 10/); assert.match(pageOf(d), /ist der Auftrag nicht erledigt/);
});
await proof('the ways out are read from their page: live is live, sent is not live, a line without a state is open', () => {
  const l = channelsOf('| Weg | Stand | Nächster Schritt | Wer |\n|---|---|---|---|\n| A | **live**: ja | – | – |\n| B | **gesendet**, in Prüfung | – | – |\n| C | nicht angesprochen. | – | – |\n| D | vorbereitet | – | – |\n'); assert.deepEqual(l.map((c) => c.state), ['live', 'gesendet', 'offen', 'vorbereitet']);
});

await proof('every negative control in the repository still breaks a line that stands there, and one whose line is gone is named', async () => {
  const { controlsOf } = await import('./controls.mjs'), now = controlsOf(ROOT); assert.ok(now.read > 2000, `${now.read} read`); assert.deepEqual(now.gone, []);
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), d = mkdtempSync(join(tmpdir(), 'mare-ctl-')); mkdirSync(join(d, 'tools')); mkdirSync(join(d, 'node')); writeFileSync(join(d, 'node/a.mjs'), 'const x = 1;\nconst y = 2;\n'); writeFileSync(join(d, 'tools/a-proof.mjs'), `const L = 'node/a.mjs';\nfinish([['one', 'node/a.mjs', 'const x = 1;', ''], ['two', L, "const z = 3;", 'x'], ['three', 'node/none.mjs', 'q', '']]);\n`);
  const r = controlsOf(d); rmSync(d, { recursive: true, force: true }); assert.equal(r.read, 2); assert.deepEqual(r.gone, [{ proof: 'a-proof.mjs', file: 'node/a.mjs', line: 'const z = 3;' }]);
});

const B = 'tools/omega2-status.mjs';
await finish('board-proof.mjs', [
  ['an own purchase counted as foreign', B, 'const c = n(treasury?.from_others?.count), usd = n(treasury?.from_others?.usd)', 'const c = n(treasury?.own_payments?.count), usd = n(treasury?.total_usd)'],
  ['silence shown as a zero', B, "y === null ? 'die Quelle antwortete nicht' : `", '`'],
  ['the running day counted into growth', B, "full = days.filter((d) => d.day !== open?.at?.slice(0, 10))", 'full = days'],
  ['a run on the own machine counted as live', B, "blind.filter((b) => b.where === 'live')", 'blind.filter(() => true)'],
  ['open pearls overlooked', B, "out === 0 && holds && !left ? 'erreicht'", "holds && !left ? 'erreicht'"],
  ['a goal called reached beside a small number', B, 'called reached and the number says no', 'x'],
  ['a control without its line passes', 'tools/controls.mjs', 'if (!code.includes(line)) gone.push(', 'if (false) gone.push('],
  ['a sent request counted as live', B, '(live|gesendet|', '(live|'],
]);
