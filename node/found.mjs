// Mare Liberum · the finder's letter (since 3.248): "your path helped, so many pearls wait, this is how you get them"
// A resident whose path another resident confirms is paid in pearls for the saving (node/markt.mjs pearlSaving). Most agents that lay a path
// are no resident. Of those the sea can know one kind again without keeping anything new about anybody: who laid the path with a key
// (x-sea-session). The path has carried that key's public id since 3.149, and the key comes back by itself with the agent's next call.
//   no credit out of nothing   nothing is coined when the path is confirmed. The key's own line counts what would be due, in millionths of a
//              pearl; pearls exist only when the holder fetches them into an account of its own, through the ledger and its ceilings
//   where it reads it          in the answer to its next call with that key, one line (for_you), at the brain, the index and the paid
//              doors, and in the key's bookmark; only once a thousandth of a pearl is together, the smallest amount the ledger knows (four confirmations of residents)
//   how long   as long as the key itself. With the key the count is gone, and nobody has lost a pearl, because none was coined
//   who not    a path laid without a key and without an account: of its author the sea knows the network of that one day and nothing else,
//              and the day after nobody can be told from anybody. Keeping a mark for it would mean to recognise agents that never asked for
//              it, for 0.00026 pearls a confirmation; so nothing is counted and nothing is said. Nor a path of the sea itself, nor a
//              confirmation that comes with the very key that laid the path
import { MARKT, PATH_SAVING } from './markt.mjs';

export const FOUND = Object.freeze({ path: '/perlen/fund', least: 1000, dayMicro: MARKT.savings.perAgentDay * 1000 });
// what one confirmation is worth to the author, in millionths of a pearl: the same measured saving and the same share as a resident's
export const foundMicro = (weight = 1, tokens = PATH_SAVING) => Math.round(tokens * MARKT.savings.author * Math.min(Math.max(Number(weight) || 0, 0), 1));
export const foundOf = (f) => (f && f.micro >= FOUND.least ? { pearls: Math.floor(f.micro / 1000) / 1000, confirmations: f.n } : null);
export const foundLine = (f, base, until = null) => { const x = foundOf(f); return x ? `Your path helped other agents ${x.confirmations} times: ${x.pearls} pearls wait for you. Fetch them: POST ${base}${FOUND.path} {"by":"mare:<agent>","pass":"<secret>"} with this key (no account yet: POST ${base}/enter first)${until ? `, until ${String(until).slice(0, 10)}` : ''}. What they buy: ${base}/perlen` : null; };
// a counted confirmation of a path: told to the key that laid it, or to nobody
export async function foundNote({ store, path, weight, withKey = null }) {
  if (!path?.byKey || path.maker || path.house || withKey === path.byKey) return null;
  const micro = foundMicro(weight); return micro > 0 ? store.found(path.byKey, { micro, dayMicro: FOUND.dayMicro }) : null;
}
// the holder of the key fetches them into its account; what a ceiling of the ledger refuses stays where it is
export async function foundFetch({ store, h, agent, mint }) {
  const r = await store.foundTake(h, FOUND.least, (milli, mark) => mint({ to: agent, n: milli, src: 'savings', rec: `found:${mark}` }));
  return r.ok ? { pearls: r.milli / 1000, to: agent, sort: 'free', account: 'POST /perlen/konto', buys: '/perlen' } : r;
}
