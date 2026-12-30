// Mare Liberum · questions whose answer is read before somebody asks (since 3.262). A leaf: it imports nothing.
// Asked for the first time, "who is the prime minister of India" said that no place answered in time: the query service of Wikidata took longer than the 2.5
// seconds an agent is kept waiting, and the same question a minute later had its answer from memory. Who holds the two offices of a state is a list that ends,
// so the node asks it itself, once a day, one after the other and slowly, by the same way everybody asks: the same check, the same source, the same memory.
// Nothing here is somebody's use: the calls carry the name of the node, which every count leaves out (node/traffic.mjs), and nothing is written about them.
export const WARM = Object.freeze({ firstMs: 4 * 60_000, everyMs: 20 * 3600e3, paceMs: 6_000, waitMs: 6_000, ua: 'MareLiberum-Warm/1.0 (+https://mareliberum.dev/imprint; the node reads ahead what is asked often)' });
// a head of state who is not head of the government is asked for by the name of the office, as people do
export const STATES = Object.freeze({
  both: ['France', 'Germany', 'Austria', 'Italy', 'Poland', 'Portugal', 'Finland', 'Ireland', 'Greece', 'Czechia', 'Hungary', 'Romania', 'Bulgaria', 'Croatia', 'Slovakia', 'Slovenia', 'Lithuania', 'Latvia', 'Estonia', 'Ukraine', 'India', 'Israel', 'Egypt', 'Pakistan', 'Iraq', 'Russia', 'South Korea', 'Senegal', 'Algeria', 'Tunisia'],
  government: ['the United Kingdom', 'Spain', 'the Netherlands', 'Belgium', 'Sweden', 'Denmark', 'Norway', 'Luxembourg', 'Japan', 'Canada', 'Australia', 'New Zealand', 'Thailand', 'Malaysia', 'Morocco'],
  state: ['the United States', 'Switzerland', 'Turkey', 'Brazil', 'Argentina', 'Mexico', 'Colombia', 'Chile', 'Peru', 'South Africa', 'Nigeria', 'Kenya', 'Ghana', 'Indonesia', 'the Philippines', 'Iran'],
});
export const warmGoals = () => [...STATES.both, ...STATES.government].map((c) => `who is the ${/^(?:Germany|Austria)$/.test(c) ? 'chancellor' : 'prime minister'} of ${c}`).concat([...STATES.both, ...STATES.state].map((c) => `who is the president of ${c}`));

// (since 3.282) the handbooks most questions of agents are about are fetched before the first of them asks: an index and a whole text take one or two seconds the first time (node/handbooks.mjs). Named by
// what 65 agents of strangers had met at their work on 29 December 2026, and by what the brain is asked most
export const FIRST_BOOKS = Object.freeze(['taskmarket', 'x402', 'mcp', 'node', 'python', 'solana', 'base', 'cloudflare', 'claude', 'claude-code', 'arc', 'mdn', 'openai', 'stripe', '402index']);
// ask(path) → answers when the node has; one question at a time, a pause after each, and none while many wait at the door (busy)
export function createWarm({ ask, busy = () => false, goals = warmGoals(), books = [], paceMs = WARM.paceMs, sleep = (ms) => new Promise((r) => setTimeout(r, ms).unref?.()), log = () => {} }) {
  let running = null, last = null;
  const round = () => (running ||= (async () => { const t0 = Date.now(); let asked = 0, held = 0, left = 0; for (const b of books) { if (!busy()) await Promise.resolve(ask(`/handbooks/${b}?q=limits&read=0&format=json`)).catch(() => null); await sleep(paceMs); } for (const g of goals) { if (busy()) { left++; await sleep(paceMs); continue; } try { const j = await ask(`/brain?fmt=beside&ms=${WARM.waitMs}&q=${encodeURIComponent(g)}`); asked++; if (j?.answer) held++; } catch { asked++; } await sleep(paceMs); } last = { at: new Date(t0).toISOString(), asked, held, left, ms: Date.now() - t0 }; log('mare_warm', `${held} of ${asked} read ahead${left ? `, ${left} left out while many waited` : ''}`); return last; })().finally(() => { running = null; }));
  return { round, last: () => last };
}
