// Mare Liberum · proof of the card under a shared link, since 30 December 2026 (node/callers.mjs takesPage, node/core.mjs)
//   card    whoever makes the card of a shared link for LinkedIn, X, Facebook, Slack, Discord, WhatsApp, Telegram, Reddit, Bluesky or Mastodon asks for "*/*" and gets the page, with its title and its picture
//   data    a program that asks for "*/*" goes on getting data, and so does such a robot at an address that ends in .json or when it asks for JSON
//   apart   the front of the node keeps the two answers apart (node/front.mjs)
// Negative controls at the end. No network. node tools/sharecard-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(() => null); process.env.MARE_SWARM_HOUSE = 'off';
const { memoryKv } = await import('../node/flow.mjs'), W = await import('../node/swarm.mjs'), kv = memoryKv(), S = W.createSwarm({ kv, read: async () => ({ text: 'x', title: 'x' }), look: async () => null, pay: async () => {} }), at = new Date().toISOString();
const o = await S.open({ kind: 'page', ask: 'Is the price clear to you?', target: 'https://mare.test/pricing', title: 'Prices', lang: 'en' }, { size: 'many', places: 10, house: true, usd: 0, sale: 'x' }); await S.set(o.id, { entries: [1, 2, 3].map((n) => ({ n, ok: true, acct: `a${n}`, net: `n${n}`, at, v: { quote: 'x', finding: `A finding of its own, number ${n}, that is long enough.`, change: 'Say it.' } })) });
const { ask } = await nodeOf({ cfg: { kv } }), RESULT = `/swarm/r/${o.token}`, ROBOTS = ['LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)', 'Twitterbot/1.0', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)', 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', 'WhatsApp/2.23.20.0', 'TelegramBot (like TwitterBot)', 'redditbot/1.0', 'Bluesky Cardyb/1.1; +mailto:support@bsky.app', 'Mastodon/4.3.0 (http.rb/5.2.0; +https://mastodon.social/)'];
let n = 0; const as = (path, ua, accept = '*/*') => ask(path, { accept, ip: `198.51.100.${(n++ % 250) + 1}`, headers: { 'user-agent': ua } });

say('card');
await proof('ten robots that make the card of a shared link get the page, with a title and a picture, at the addresses people share', async () => {
  for (const ua of ROBOTS) for (const p of [RESULT, '/swarm', '/customers', '/earn']) { const r = await as(p, ua); assert.equal(r.s, 200, `${p} ${ua}`); assert.match(String(r.h.get('content-type')), /^text\/html/, `${p} for ${ua.slice(0, 24)}`); assert.match(r.x, /<meta property="og:title" content="[^"]{10,}"/); assert.match(r.x, /<meta property="og:image" content="https:\/\/[^"]+"/); }
});
say('data');
await proof('a program that asks for anything goes on getting data; the same robot does at an address of data, and when it asks for JSON', async () => {
  for (const p of [RESULT, '/swarm', '/customers']) assert.match(String((await as(p, 'curl/8.9.1')).h.get('content-type')), /^application\/json/, p); assert.match(String((await as('/swarm.json', ROBOTS[0])).h.get('content-type')), /^application\/json/); assert.match(String((await as('/swarm', ROBOTS[1], 'application/json')).h.get('content-type')), /^application\/json/);
  assert.match(String((await as('/swarm', 'SomeOtherBot/1.0')).h.get('content-type')), /^application\/json/, 'a robot nobody named');
});
await finish('sharecard-proof.mjs', [
  ['the makers of cards get data again', 'node/core.mjs', "takesPage(who, req.headers.get('user-agent'))", 'INDEXERS.has(who.kind)'],
  ['LinkedIn is forgotten', 'node/callers.mjs', '/LinkedInBot|Twitterbot|', '/Twitterbot|'],
  ['every robot gets the page', 'node/callers.mjs', "|| CARDS.test(String(ua || ''))", "|| /bot/i.test(String(ua || ''))"],
]);
