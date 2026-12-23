// Mare Liberum · the two offers the provider of a service pays for (since 3.249), as numbers: the 0800 line (node/freeline.mjs) and the Zeugnis
// (node/zeugnis.mjs). The price stands here and nowhere else. A leaf: it imports nothing, so the shop can read it before anything else is there.
export const LINE = Object.freeze({ path: '/0800', data: '/0800.json', de: '/de/0800', deData: '/de/0800.json', format: 'line/1', sku: 'meer_0800_30', slot: 'nummer_0800', header: 'x-mare-0800',
  eur: 99, days: 30, calls: 100_000, trialDays: 7, trialCalls: 1000, trialEveryDays: 365, trialsPerNetDay: 5, most: 2000, flushMs: 15_000, ahead: 25, keepDays: 40, index: '0800:hosts' });
export const CERT = Object.freeze({ path: '/zeugnis', data: '/zeugnis.json', de: '/de/zeugnis', deData: '/de/zeugnis.json', format: 'zeugnis/1', sku: 'meer_zeugnis_30', slot: 'zeugnis', eur: 19, days: 30, ms: 10_000, bytes: 65_536,
  most: 1000, perPass: 40, side: 4, tickMs: 60_000, slowMs: 3000, lastFailures: 8, index: 'zeugnis:list', hosts: 'zeugnis:hosts', hostLines: 3000, flushMs: 15_000, keepDays: 40, token: 'mareliberum-zeugnis' });
