// Mare Liberum · the weekly proof (since 3.106): GET /week.json gathers the numbers of the last seven UTC days in one document,
// for the agent that writes the proof every Sunday. It reads what the node already counts and adds nothing of its own:
//   code       releases of the week (node/open.mjs RELEASES), with the version that is live now
//   keys       keys opened, keys that used a probe, keys with a first payment (node/session.mjs, per UTC day)
//   calls      working sessions from outside (node/open.mjs workDays) and calls at the MCP door (mcpTools)
//   paid       orders through /api/buy in the week by SKU and status (node/shop.mjs), the till's sales in all (the treasury)
//   conversion keys with a payment / keys opened, both of the week
//   lost       the one number that lost against its target: the money of the week against the pace 500,000 € by 31 Dec asks for
// Money is told apart by its unit: USDC seen to arrive on chain, euros of invoices paid. Card payments run through Stripe and
// never through this node, so they are not here; the line says so instead of guessing them.
export const WEEK = Object.freeze({ days: 7, goalEur: 500_000, goalBy: '2026-12-31T23:59:59+01:00', goalFrom: '2026-12-01T00:00:00+01:00' });

const DAY_MS = 86_400_000;
export const weekDays = (now = Date.now(), n = WEEK.days) => { const d = new Date(now).toISOString().slice(0, 10); return Array.from({ length: n }, (_, i) => new Date(Date.parse(d) - (n - 1 - i) * DAY_MS).toISOString().slice(0, 10)); };
const r2 = (x) => Math.round((Number(x) || 0) * 100) / 100;
// one release as {version, at, pr}, whether it came as an object (node/open.mjs) or as a row [version, at, pr]
export const releaseRow = (r) => (Array.isArray(r) ? { version: r[0] || null, at: r[1] ?? null, pr: r[2] ?? null } : { version: r?.version || null, at: r?.at ?? null, pr: r?.pr ?? null });

// the document from what the node counted: every input may be missing, and a missing count says so (null), never 0
export function weekDoc({ base, now = Date.now(), version, releases = [], keyDays = [], work = null, mcp = null, orders = [], treasury = null, toll = null, n = WEEK.days }) {
  // (since 3.113) n = 1: the same document for one UTC day (/day.json), its pace the goal's pace for one day
  const days = weekDays(now, n), from = days[0], to = days[days.length - 1], inWeek = (t) => { const d = String(t || '').slice(0, 10); return d >= from && d <= to; };
  // (since 3.109) RELEASES of node/open.mjs is a list of objects {version, at, pr, what}; a row as [version, at, pr] is still read
  // (since 3.258) one that has its change but not yet its day went live while the next was proven: the next release tells its day, and only the newest is "live now"
  const shipped = releases.map(releaseRow).filter((r) => r.version && ((r.at == null && !r.pr) || (r.at && inWeek(new Date(r.at).toISOString())))).map((r) => ({ version: r.version, at: r.at || 'live now', pr: r.pr || null }));
  const sum = (k) => (keyDays.length ? keyDays.reduce((a, d) => a + (Number(d?.[k]) || 0), 0) : null);
  const keys = { opened: sum('opened'), used_a_probe: sum('used_keys'), probes_spent: sum('spent_keys'), first_payment: sum('paid_keys'), probe_calls: sum('probe_calls'), by_day: keyDays };
  const workWeek = work?.days ? work.days.filter((d) => days.includes(d.day)) : null;
  const mcpWeek = mcp?.days ? mcp.days.filter((d) => days.includes(d.day)) : null;
  const calls = { working_sessions: workWeek ? workWeek.reduce((a, d) => a + (d.sessions || 0), 0) : null, mcp_tool_calls: mcpWeek ? mcpWeek.reduce((a, d) => a + Object.values(d.tools || {}).reduce((x, y) => x + (Number(y) || 0), 0), 0) : null,
    by_day: workWeek ? workWeek.map((d) => ({ day: d.day, sessions: d.sessions })) : null };
  const real = orders.filter((o) => !o.test && inWeek(o.at)), paid = real.filter((o) => o.status === 'paid');
  const bySku = {};
  for (const o of real) {
    const x = (bySku[o.sku] ||= { orders: 0, paid: 0, paid_usdc: 0, paid_eur: 0, open_eur: 0 }); x.orders++;
    if (o.status === 'paid') { x.paid++; if (o.method === 'invoice' || o.method === 'partner') x.paid_eur = r2(x.paid_eur + (Number(o.eur ?? o.usdc) || 0)); else x.paid_usdc = r2(x.paid_usdc + (Number(o.usdc) || 0)); }
    else if (['invoiced', 'billed'].includes(o.status)) x.open_eur = r2(x.open_eur + (Number(o.eur ?? o.usdc) || 0));
  }
  const paidUsdc = r2(paid.filter((o) => !['invoice', 'partner'].includes(o.method)).reduce((a, o) => a + (Number(o.usdc) || 0), 0));
  const paidEur = r2(paid.filter((o) => ['invoice', 'partner'].includes(o.method)).reduce((a, o) => a + (Number(o.eur ?? o.usdc) || 0), 0));
  const payingKeys = new Set(paid.map((o) => o.key_id).filter(Boolean)).size;
  const conversion = { keys_opened: keys.opened, keys_paid: keys.first_payment, orders_paid: paid.length, paying_keys_of_orders: payingKeys,
    rate: keys.opened ? Math.round(((keys.first_payment || 0) / keys.opened) * 10_000) / 10_000 : null, read: 'keys with a first payment in the week / keys opened in the week (each key counted once a day)' };
  // the target: 500,000 € by 31 Dec. The pace it asks for from today is what is still missing over the days left, times seven
  const goalEnd = Date.parse(WEEK.goalBy), left = Math.max(1, Math.ceil((goalEnd - now) / DAY_MS));
  const allIn = r2((Number(treasury?.total_usd) || 0) + (Number(toll?.settled_usd) || 0) + paidEur);
  const weekIn = r2(paidUsdc + paidEur), needWeek = r2(((WEEK.goalEur - allIn) / left) * n);
  const lost = { what: n === 1 ? 'money of the day against the daily pace the goal asks for (500,000 € by 31 Dec 2026)' : 'money of the week against the weekly pace the goal asks for (500,000 € by 31 Dec 2026)', target_eur: needWeek, actual: weekIn, short_by: r2(Math.max(0, needWeek - weekIn)), days_left: left,
    unit: 'USDC counted one to one as euros here: a named approximation, not a rate', lost: weekIn < needWeek };
  return {
    what: n === 1 ? 'the daily proof of Mare Liberum: what the node counted today (UTC)' : 'the weekly proof of Mare Liberum: what the node counted in the last seven UTC days', from, to, at: new Date(now).toISOString(), version,
    code: { releases: shipped.length, list: shipped },
    keys, calls,
    paid: { orders: real.length, orders_paid: paid.length, paid_usdc: paidUsdc, paid_eur: paidEur, open_eur: r2(real.filter((o) => ['invoiced', 'billed'].includes(o.status)).reduce((a, o) => a + (Number(o.eur ?? o.usdc) || 0), 0)), by_sku: bySku,
      till_all_time: treasury ? { total_usd: Number(treasury.total_usd) || 0, total_count: Number(treasury.total_count) || 0, today_usd: Number(treasury.today_usd) || 0 } : null, toll_all_time_usd: toll ? Number(toll.settled_usd) || 0 : null,
      card: 'card payments run through Stripe and never through this node: not counted here' },
    conversion, lost,
    sources: { prices: `${base}/prices.json`, treasury: `${base}/treasury.json`, open: `${base}/open.json`, savings: `${base}/savings.json` },
    rule: 'counts only; a count the node does not hold is null, never 0. Tests and the sea\'s own calls are left out where the counters leave them out.',
  };
}
