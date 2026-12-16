// Mare Liberum · a refusal that leads on (since 3.226): who asks /entry or /standing for an id the sea does not hold got a 404
// whose next call was the same door without the id, promised with 200, and that call answered 404 again. The answer now names a
// call that does answer: a search with the words of the id, or the list of the residents. It also says whether the id was
// missing or is unknown. The value of the caller stands only inside the address, encoded, never in a sentence or bare in a
// header. This leaf imports nothing; node/core.mjs hands the header on as the answer's own next call (x-mare-next-own).
const WORDS = 8, CHARS = 80;
// the words of an id that a search can use: its site and its name, without the scheme, the namespace and the kind
export function wordsOfId(value) {
  const s = String(value ?? '').replace(/^\s*urn:air:/i, ''), parts = s.split(':').filter((x, i) => !(i === 1 && /^(?:mcp|a2a|agent|x402|ucp|actor|merchant|api)$/i.test(x)));
  const words = parts.join(' ').split(/[^\p{L}\p{N}.]+/u).map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean).slice(0, WORDS);
  return Array.from(words.join(' ')).slice(0, CHARS).join('').trim();
}
export function nextFor(door, value, base) {
  const call = (path, gives) => ({ method: 'GET', url: `${base}${path}`, expect_status: 200, gives });
  if (door === '/standing') return call('/here', 'the residents of the sea with their ids; ask /standing?agent=<id> with one of them');
  const words = wordsOfId(value);
  return words ? call(`/search?q=${encodeURIComponent(words)}`, 'entries whose words are closest to this id (there may be none), each with its identifier for /entry?id=')
    : call('/search?q=weather', 'an example: put your own words in q; every result carries its identifier for /entry?id=');
}
// the parts of the answer: what is missing, and the headers that carry the next call
export function notFoundOf(door, value, base) {
  const given = String(value ?? '').trim() !== '', name = door === '/standing' ? 'agent' : 'id';
  return { body: { error: { code: 'NOT_FOUND', message: !given ? `no id given: ask ${door}?${name}=<id>` : door === '/standing' ? 'no resident with this id' : 'unknown identifier' } }, headers: { 'x-mare-next-own': JSON.stringify(nextFor(door, value, base)) } };
}
