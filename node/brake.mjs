// Mare Liberum · the brake of the till (since 3.250, order G-11): a program that sells by itself must not run past a line of the tax law at night.
// The seller is a small business under § 19 UStG and writes on every receipt that no VAT is charged. Since 2025 that ends within the running year with
// the very sale that lifts the turnover of the year above 100,000 euros, and for the whole next year when a year brought more than 25,000. The aim
// of this house is 500,000; so the line is no footnote but the first thing it would hit. The brake knows the confirmed income of the UTC year:
//   next year   above 25,000: the operator is told that from 1 January on VAT has to be charged
//   near        from 80 % of 100,000 on: he is told that the line comes close
//   stop        as soon as the dearest offer could cross the line by itself: the doors of the till rest and say so, everything free stays open
// MARE_VAT=regular, set by the operator after he has changed over, takes the brake off. It is a safety catch and no tax advice.
// Cents of dollars are counted like cents of euros: a dollar is worth less than a euro, so the brake reaches the line a little early and never late.
// A leaf: it imports nothing.
export const BRAKE = Object.freeze({ year: 100_000, next: 25_000, near: 0.8, dearest: 9_900, freshMs: 60_000 });
export function createBrake({ kv, total, now = () => Date.now(), vat = process.env.MARE_VAT, law = BRAKE, log = () => {} } = {}) {
  let at = 0, last = null, going = null, said = ''; const regular = () => String(vat || '').trim().toLowerCase() === 'regular', yearOf = (t) => new Date(t).toISOString().slice(0, 4);
  const judge = (sum) => (regular() ? 'regular' : sum + law.dearest > law.year ? 'stop' : sum >= law.year * law.near ? 'near' : sum > law.next ? 'next year' : 'open');
  async function look() {
    const t = now(), y = yearOf(t), all = Number(await total()); if (!Number.isFinite(all)) throw new Error('the books gave no sum');
    // the books give the sum of all time; what stood there when the year began does not belong to it
    const k = `brake:before:${y}`; let before = await kv.get(k); if (before == null) { const was = await kv.get(`brake:before:${Number(y) - 1}`); before = was == null ? 0 : (await kv.get(`brake:seen:${Number(y) - 1}`)) ?? 0; await kv.set(k, before, 800 * 86_400); }
    await kv.set(`brake:seen:${y}`, all, 800 * 86_400); const sum = Math.max(0, all - before), state = judge(sum); last = { state, year: y, sum: Math.round(sum * 100) / 100, line: law.year, at: new Date(t).toISOString() }; at = t; if (state !== said) { said = state; if (state !== 'open' && state !== 'regular') log('mare_brake', `${state}: ${last.sum} of ${law.year} in ${y}`); } return last;
  }
  const fresh = () => (going ||= look().catch((e) => { log('mare_brake', e?.message); return last; }).finally(() => { going = null; }));
  return {
    look: fresh,
    // asked before every sale: what the last look said, at once; it looks again behind it when that is a minute old. Never looked: it goes on, and looks
    rests() { if (now() - at > law.freshMs) fresh(); return last?.state === 'stop'; },
    say: () => (last ? { ...last, what: { open: 'weit von der Grenze entfernt', 'next year': `mehr als ${law.next.toLocaleString('de-DE')} € in diesem Jahr: ab dem 1. Januar gilt die Kleinunternehmer-Regel (§ 19 UStG) nicht mehr`, near: `nahe an ${law.year.toLocaleString('de-DE')} €: vorher auf die normale Umsatzsteuer umstellen`, stop: 'die Kasse ruht: der nächste große Verkauf könnte die Grenze überschreiten. Umstellen, dann MARE_VAT=regular setzen', regular: 'Umsatzsteuer wird normal berechnet, die Bremse ist aus' }[last.state] } : null),
  };
}
