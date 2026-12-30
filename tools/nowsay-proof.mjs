// Proof of "now": the date, the clock and the calendar for whoever has none (since 3.283; node/nowsay.mjs).
//   node tools/nowsay-proof.mjs                → the proofs, then the negative controls
//   node tools/nowsay-proof.mjs --no-controls
// No network and no money.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { finish, noNetwork, nodeOf, proof } from './omega-kit.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); noNetwork();
const { datesIn, nowAsk, nowSay, weekOf } = await import('../node/nowsay.mjs'), NOW = Date.parse('2026-12-30T07:53:16Z'), say = (q, now = NOW) => nowSay(nowAsk(q), { now });

await proof('the date, the time in UTC, the year, the month and the calendar week, in English and in German, however it is asked', async () => {
  for (const [v, l] of Object.entries({ '2026-12-30': ["today's date", 'What is the current date?', 'what day is it today', 'what is the date', 'please tell me the date today', 'welcher Tag ist heute', 'Welches Datum haben wir heute?', 'der wievielte ist heute'], '2026-12-30T07:53:16Z': ['current UTC date and time', "Look up today's date and time in UTC", 'utc time now', 'what time is it', 'current time in ISO 8601', 'wie spät ist es', 'aktuelle Uhrzeit UTC'], 2026: ['what year is it', 'current year', 'welches Jahr haben wir'], 53: ['what calendar week is it', 'current ISO week number', 'welche Kalenderwoche haben wir'], 1798617196: ['current unix timestamp', 'what is the epoch time right now', 'aktuelle Unixzeit'], 1798617196000: ['unix time now in milliseconds'], 'December 2026': ['which month is it now'] })) for (const q of l) { const s = say(q); assert.equal(s?.value, v, q); assert.ok(s.text.includes('2026-12-30') || v === '53', s.text); }
  assert.equal(say('what is the date').text, 'It is Wednesday, 30 December 2026, 07:53 UTC (2026-12-30T07:53:16Z).'); assert.equal(say('wie spät ist es').text, 'In Deutschland ist es 08:53 Uhr, in UTC 07:53 Uhr, Mittwoch, 30. Dezember 2026 (2026-12-30T07:53:16Z).');
  // the clock is asked anew each time
  assert.equal(say('what year is it', Date.parse('2027-01-01T00:00:01Z')).value, '2027'); assert.equal(say('what year is it', Date.parse('2026-12-31T23:59:59Z')).value, '2026');
});
await proof('the calendar week follows ISO 8601: weeks begin on Monday, and the first is the one with the first Thursday', async () => {
  for (const [d, w, y] of [['2026-12-31', 53, 2026], ['2027-01-01', 53, 2026], ['2027-01-03', 53, 2026], ['2027-01-04', 1, 2027], ['2025-12-29', 1, 2026], ['2025-12-28', 52, 2025], ['2024-12-30', 1, 2025], ['2020-12-31', 53, 2020], ['2021-01-03', 53, 2020], ['2023-01-01', 52, 2022]]) assert.deepEqual(weekOf(Date.parse(`${d}T12:00:00Z`)), { week: w, year: y }, d);
});
await proof('a Unix time as a date and a date as Unix time, in seconds and in milliseconds, with the zone that was named', async () => {
  for (const [q, v] of [['convert 1767225600 to date', '2026-01-01T00:00:00Z'], ['1767225600 to UTC', '2026-01-01T00:00:00Z'], ['what date is unix timestamp 1735689600000', '2025-01-01T00:00:00Z'], ['Zeitstempel 1767225600 in Datum umrechnen', '2026-01-01T00:00:00Z'], ['epoch 999999999 as utc', '2001-09-09T01:46:39Z'], ['2027-01-01 to unix timestamp', '1798761600'], ['convert 2027-01-01T12:30:00+01:00 to epoch', '1798803000'], ['2027-01-01 12:30 UTC to unix time', '1798806600'], ['1 January 2027 as unix timestamp', '1798761600']]) assert.equal(say(q)?.value, v, q);
  assert.match(say('2027-01-01 to unix timestamp').text, /counted in UTC/); assert.doesNotMatch(say('convert 2027-01-01T12:30:00+01:00 to epoch').text, /counted in UTC/);
});
await proof('the weekday of a date and the days between two, in every way a date is written; a date that does not exist or could be two gives none', async () => {
  for (const [q, v] of [['what day of the week is 2027-01-01', 'Friday'], ['which weekday was 14 March 2019', 'Thursday'], ['what weekday was March 14th, 2019', 'Thursday'], ['Welcher Wochentag ist der 24.12.2027?', 'Freitag'], ['how many days between 2026-12-30 and 2027-03-01', '61'], ['Wie viele Tage liegen zwischen dem 1.1.2027 und dem 24.12.2027?', '357'], ['days from January 1, 2027 to December 31, 2027', '364'], ['how many days between 2024-02-28 and 2024-03-01', '2'], ['how many days between 2027-03-01 and 2026-12-30', '61'], ['how many weeks between 2026-01-01 and 2026-12-31', '52']]) assert.equal(say(q)?.value, v, q);
  assert.match(say('which weekday was 14 March 2019').text, /was a Thursday/); assert.match(say('what day of the week is 2027-01-01').text, /is a Friday/); assert.deepEqual(datesIn('from 2027-02-30').dates, []); for (const q of ['01/02/2027 weekday', '2026-13-45 weekday', 'what day of the week is 31.02.2027']) assert.equal(nowAsk(q), null, q);
});
await proof('a question that only sounds like it is left to the others: a meaning, another place, a release, an event, code', async () => {
  for (const q of ['what is time', 'what is unix time', 'what is a week', 'how many days has a week', 'what time is it in Tokyo', 'release date of Python 3.14', 'when is Easter', 'what is the date of the next election', 'current week', 'what is the day after tomorrow', 'epoch', 'time', 'date', 'today', '1767225600', '2027-01-01', 'population of Germany 2024', 'convert 1234567890 bytes to MB', 'what happened on 14 March 2019', 'which year was the best', 'the current time zone of Berlin', 'how old is the universe in years', 'date format in postgres', 'python get current date', 'how do I get the current unix timestamp in bash', 'price of BTC on 2026-12-01', 'was ist die Zeit', 'wie viel Uhr ist es in Tokio', 'Welche Tage sind Feiertage', 'phone 1767225600', 'x'.repeat(5000)]) assert.equal(nowAsk(q), null, q.slice(0, 60));
  const t0 = Date.now(); for (const s of ['1 '.repeat(70), '§'.repeat(140), '2027-01-01 '.repeat(12), 'january '.repeat(17)]) nowAsk(s); assert.ok(Date.now() - t0 < 200); assert.equal(nowSay(null), null);
});
await proof('on the node: the brain answers at once at each of its doors, the reviewed door as before; and this proof stands in package.json', async () => {
  const N = await nodeOf(), UA = 'a-agent/1.0', day = () => new Date().toISOString().slice(0, 10); let d0 = day(), r = (await N.ask(`/brain?q=${encodeURIComponent("today's date")}&fmt=beside`, { ua: UA })).j; assert.ok([d0, day()].includes(r.value), JSON.stringify(r)); assert.equal(r.stage, 'answered'); const c = await N.ask(`/think?q=${encodeURIComponent('1767225600 to UTC')}&fmt=compact`, { ua: UA }); assert.equal(c.j.answer.value, '2026-01-01T00:00:00Z'); assert.match(c.h.get('cache-control'), /no-store/, 'an answer that is old in a second is kept nowhere');
  const m = (await N.ask('/mcp/lean', { method: 'POST', headers: { accept: 'application/json, text/event-stream' }, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'think', arguments: { q: 'what calendar week is it' } } }, ua: UA })).j; assert.match(m.result.content[0].text, /calendar week \d+ of 20\d\d/); assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:nowsay'], 'node tools/nowsay-proof.mjs');
});

const F = 'node/nowsay.mjs', CONTROLS = [
  ['any word may stand in the question', F, 'const de = !every(l, EN); if (de && !every(l, DE)) return null;', 'const de = !every(l, EN);'],
  ['the meaning of a word is taken for a question about now', F, "'datum')); if (!now) return null;", "'datum'));"],
  ['a week begins on Sunday', F, '(d.getUTCDay() + 6) % 7', 'd.getUTCDay()'],
  ['the zone that was named is not heard', F, '- off) * 60_000', ') * 60_000'],
  ['a day that does not exist is another day', F, 'if (y < 1 || y > 9999 || x.getUTCMonth() !== mo - 1 || x.getUTCDate() !== d) return { dates: [], left };', ''],
  ['milliseconds are read as seconds', F, 'ms: n[1].length === 13 ? Number(n[1]) : Number(n[1]) * 1000', 'ms: Number(n[1]) * 1000'],
  ['the brain is not told', 'node/core.mjs', 'const clock = ctx.readOnly ? null : nowSay(nowAsk(goal));', 'const clock = null;'],
];
await finish('nowsay-proof.mjs', CONTROLS);
