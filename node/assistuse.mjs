// Mare Liberum · connected or used (since 3.211, "Verbindung oder Nutzung"). The census counts every request an assistant
// (Claude, ChatGPT, Perplexity …) makes for a person. A host program opens its MCP connection when a chat begins: it shakes hands
// and lists the tools, though nobody has asked anything. On 15 Dec 2026 such openings were most of the visits under Claude's
// name, and the sea could not tell them from a question. This leaf counts the two apart.
//   uses      a tool called, a resource or a prompt read, or a page or data door opened
//   connects  the handshake, a ping, a notification, a list of tools, resources or prompts, and the files a program reads to find
//             the door (/robots.txt, /.well-known/*)
//   once      a request counts once, a batch too: it is a use when one call in it is a use
//   who       callers whose client string names an assistant (the kind "assistant" of the census); never a crawler, a program, a
//             browser or the sea's own calls. The sea does not know whose assistant it is: the scheduled runs of its own team stand
//             here like anyone's, their opening under connects, the tools they call under uses, and the rule says so
//   kept      two whole numbers per assistant and UTC day (assistuse:day:<YYYY-MM-DD>, as long as the day's funnel); never an
//             address, a tool's name, a path, a question or the client string
//   pages     (since 3.259) and, for a page, which KIND of page it was (assistuse:pages:<YYYY-MM-DD>): an entry, the map of a site, or one of the sea's own
//             pages by its name. In December 2026 ChatGPT opened some 120 pages a day for people and the sea could not say whether they were
//             entries, guides or tables, so it did not know what to make better. Which entry or which site it was is never kept
//   same      no answer changes, and a store that fails never stops one
//   shown     /funnel.json, field assistants: today and the last seven days by assistant, one line, the rule; with
//             ?day=YYYY-MM-DD the two numbers of that day
// The module imports nothing.

export const ASSIST_USE = Object.freeze({
  // the names as the census says them → the key of the count and the words a person reads
  names: Object.freeze({ Claude: 'claude', 'Claude Code': 'claude_code', ChatGPT: 'chatgpt', Perplexity: 'perplexity', 'Google agent': 'google', 'Meta AI': 'meta', Mistral: 'mistral' }),
  keepSeconds: 40 * 86400,
  days: 7,
});
const KEYS = new Set([...Object.values(ASSIST_USE.names), 'other']);
const WORDS = Object.freeze({ ...Object.fromEntries(Object.entries(ASSIST_USE.names).map(([word, key]) => [key, word])), other: 'another assistant' });
const USES = new Set(['tools/call', 'resources/read', 'prompts/get']);

export const ASSIST_USE_RULE = 'Requests whose client string names an assistant, counted once each per UTC day. uses: a tool called, a resource or a prompt read, or a page or data door opened. connects: only the opening of a connection (handshake, ping, notification, a list of tools) or the files a program reads to find the door (/robots.txt, /.well-known/*). A chat that has the sea connected opens the connection even when nobody asks anything. The sea does not know whose assistant it is, so the scheduled runs of its own team are in both numbers. For a page also its kind is counted: an entry of the index, the map of a site, a page read for somebody, or one of the sea\'s own pages by name; never which entry or which site. Nothing else is kept, never an address, a tool name or a question.';

// What one request to an MCP door was: the calls of its body (one, or a batch) → 'uses', 'connects', or null when it holds no call.
export function useOf(list) {
  const methods = (Array.isArray(list) ? list : [list]).map((m) => m?.method).filter((m) => typeof m === 'string' && m);
  if (!methods.length) return null;
  return methods.some((m) => USES.has(m)) ? 'uses' : 'connects';
}

// The kind of page behind a path: a family (/e, /site …), one of the sea's own pages (own: the set of their paths), or 'other'. What stands behind the family is dropped.
const FAMILY = /^\/(e|site|r|read|index|maker|zeugnis|reef|with|repos|brief|works|seen|history|deal|buy|atlas|law|manual|d|go|search|find|brain|api|facts|guides|dock|x402|c)(?=\/|\.|$)/;
export function pageKindOf(path, own = null) { const p = String(path || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/', bare = p.replace(/\.(?:json|md|txt)$/, ''); if (own && (own.has(p) || own.has(bare))) return own.has(p) ? p : bare; const m = FAMILY.exec(p); return m ? `/${m[1]}` : 'other'; }
const PAGES = 400, addPages = (...srcs) => { const o = {}; for (const src of srcs) for (const [key, l] of Object.entries(src || {})) if (KEYS.has(key) && l && typeof l === 'object') for (const [kind, n] of Object.entries(l)) if (/^(?:other|\/[a-z0-9./-]{0,60})$/.test(kind) && num(n)) { const at = (o[key] ||= {}); if (kind in at || Object.keys(at).length < PAGES) at[kind] = (at[kind] || 0) + n; } return o; };
export const topPages = (byWho, most = 25) => { const all = {}; for (const l of Object.values(byWho || {})) for (const [k, n] of Object.entries(l)) all[k] = (all[k] || 0) + n; return Object.entries(all).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, most).map(([page, uses]) => ({ page, uses })); };

// What one request to any other door was: the path alone decides, never its query.
export const useOfPath = (path) => (/^\/(robots\.txt$|\.well-known(\/|$))/.test(String(path || '/')) ? 'connects' : 'uses');

const num = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
const sum = (...srcs) => { const o = {}; for (const src of srcs) for (const [key, c] of Object.entries(src || {})) if (KEYS.has(key) && c && typeof c === 'object') { const at = (o[key] ||= { uses: 0, connects: 0 }); at.uses += num(c.uses); at.connects += num(c.connects); } return o; };

// The one line a person and the Lotse read: the uses of a day by assistant, most first, then the openings as one number.
export function assistUseLine(today) {
  const t = sum(today), used = Object.keys(t).filter((k) => t[k].uses).sort((a, b) => t[b].uses - t[a].uses);
  const uses = used.reduce((s, k) => s + t[k].uses, 0), connects = Object.values(t).reduce((s, c) => s + c.connects, 0);
  return `Assistants used the sea ${uses} times today${used.length ? ` (${used.map((k) => `${WORDS[k]} ${t[k].uses}`).join(', ')})` : ''}; ${connects} more requests only opened a connection.`;
}

// The counter of one node. kv: the node's store; now: the clock (ISO).
export function createAssistUse(kv, { now = () => new Date().toISOString() } = {}) {
  let pend = {}, seen = {}, chain = Promise.resolve();
  const dayKey = (d) => `assistuse:day:${d}`, pageKey = (d) => `assistuse:pages:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend, look = seen; pend = {}; seen = {};
    for (const [d, b] of Object.entries(snap)) {
      try { await kv.set(dayKey(d), sum(await kv.get(dayKey(d)), b), ASSIST_USE.keepSeconds); } catch { pend[d] = sum(pend[d], b); }
    }
    for (const [d, b] of Object.entries(look)) { try { await kv.set(pageKey(d), addPages(await kv.get(pageKey(d)), b), ASSIST_USE.keepSeconds); } catch { seen[d] = addPages(seen[d], b); } }
  }).catch(() => {}));
  const pagesOf = async (d) => addPages(await Promise.resolve(kv?.get(pageKey(d))).catch(() => null), seen[d]);
  const dayOf = async (d) => sum(await Promise.resolve(kv?.get(dayKey(d))).catch(() => null), pend[d]);
  return {
    // who: the caller as the census names it ({kind, name}); what: 'uses' or 'connects' (null counts nothing); page: the kind of page, for a page
    count(who, what, page = null) {
      if (!kv || who?.kind !== 'assistant' || (what !== 'uses' && what !== 'connects')) return false;
      const key = Object.hasOwn(ASSIST_USE.names, who.name) ? ASSIST_USE.names[who.name] : 'other', d = now().slice(0, 10);
      pend[d] = sum(pend[d], { [key]: { [what]: 1 } }); if (page && what === 'uses') seen[d] = addPages(seen[d], { [key]: { [page]: 1 } }); flush(); return true;
    },
    settle: () => chain,
    // one day alone, by assistant
    async day(d) { await chain; return dayOf(d); },
    // today and the last seven days by assistant, one line, the rule
    async stats() {
      await chain;
      const today = now().slice(0, 10), days = Array.from({ length: ASSIST_USE.days }, (_, i) => new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10));
      const [per, look] = await Promise.all([Promise.all(days.map(dayOf)), Promise.all(days.map(pagesOf))]), week = addPages(...look);
      return { today: per[0], last_7_days: sum(...per), pages: { today: topPages(look[0]), last_7_days: topPages(week), by_assistant: Object.fromEntries(Object.entries(week).map(([k, l]) => [k, topPages({ [k]: l }, 12)])) }, line: assistUseLine(per[0]), rule: ASSIST_USE_RULE };
    },
  };
}
const INST = new WeakMap();
export const assistUseOf = (kv) => { if (!kv) return null; let a = INST.get(kv); if (!a) INST.set(kv, (a = createAssistUse(kv))); return a; };
