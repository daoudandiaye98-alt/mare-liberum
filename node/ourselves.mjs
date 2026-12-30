// Mare Liberum · what this place says about itself (since 3.283). An agent that finds the brain for the first time asks the brain about the brain: what it is, who runs it, whether it needs a
// key, what is free, what becomes of the words it sends. Until 3.282 those questions went the way of every other: "does Mare Liberum need an API key?" brought a search for Mozilla bugs, and
// "what does the header x-sea-delta mean?" brought nothing at all. The answers stand on pages of this node; the prices come out of the modules that charge them (node/tariff.mjs).
// It is the place speaking about itself, and every answer says so where that matters: nobody should trust a house because the house says it can be trusted.
//   selfAsk(text)                         → null, or { topic }: what, who, key, price, limits, safe, data, earn, connect, delta, up, or 'else' for the guide
//   selfAnswer(ask, base, facts)          → { text, value, what, page } or null
// A leaf: the numbers are handed in or read from the price modules; it asks nobody.
import { DEAL } from './deal.mjs';
import { FIRST, MICRO } from './nextcall.mjs';
import { PACKPAY } from './packpay.mjs';
import { FREE } from './pricing.mjs';
import { doorsOf } from './tariff.mjs';
import { SELLER } from './offers.mjs';
import { SESSION } from './session.mjs';

export const OURSELVES = Object.freeze({ guide: '/llms.txt', full: '/guide.txt', about: '/about', imprint: '/impressum', security: '/security', privacy: '/privacy', connect: '/connect', source: 'https://github.com/daoudandiaye98-alt/mare-liberum' });
const HOST = /\bmareliberum\.dev\b/i, NAME = /\bmare[\s-]?liberum\b/i, OWN = /\bx-sea-(?:delta|engine)\b/i;
// a book of 1609, a ship of a human rights group, a yacht and some songs carry the same name; whoever asks for them does not mean this place
const OTHER = /\b(?:grotius|groot|de groot|1609|16\d\d|book|treatise|pamphlet|essay|chapters?|published|author|wrote|written|ship|vessel|boat|yacht|sail(?:ing|ed)?|crew|captain|aegean|lesbos|lesvos|refugees?|migrants?|ngo|latin|translat\w+|seas? law|law of the sea|international law|legal (?:term|principle|concept)|doctrine|freedom of the seas?|high seas|völkerrecht|dutch|portuguese|east india|selden|mare clausum|album|song|band|lyrics|film|movie|buch|schiff|autor|geschrieben)\b/i;
// what makes a question that only says "Mare Liberum" one about this place
const HERE = /\b(?:agents?|ai|api|ip|mcp|keys?|accounts?|sign[\s-]?(?:up|in)|log[\s-]?in|tokens?|requests?|calls?|endpoints?|headers?|servers?|brain|unibrain|sonar|x402|usdc|wallets?|free|costs?|prices?|pricing|limits?|quota|safe|legit|scam|trust\w*|privacy|gdpr|data|store|log(?:s|ged)?|connect|install|configure|claude|chatgpt|cursor|gemini|codex|bots?|uptime|status|website|web ?site|domain|service|platform|marketplace|earn|bount(?:y|ies)|tasks?|run(?:s|ning)?|operat\w+|own(?:s|er|ed)?|company|contact|imprint|impressum|use|work(?:s|ing)?)\b/i;
const TOPICS = [
  ['delta', /\bx-sea-delta\b/i],
  ['who', /\bwho(?:'s| is| are)?\b[^?]{0,40}\b(?:runs?|running|owns?|owner|operat\w+|made|makes|built|created?|behind|maintains?|develop\w*|responsible)\b|\b(?:operator|owner|imprint|impressum|legal notice|contact|e-?mail|support address|which company|what company|wer betreibt|betreiber|kontakt)\b/i],
  ['safe', /\b(?:safe|safely|legit(?:imate)?|scam\w*|trust\w*|malware|malicious|phishing|fraud\w*|secure|security|dangerous|risks?|risky|reliable|reputable|sicher|seriös|vertrauen)\b/i],
  ['data', /\b(?:privacy|gdpr|dsgvo|personal data|confidential|(?:store|stores|stored|keep|keeps|kept|save|saves|saved|log|logs|logged|track|tracks|collect|collects|retain|retains|see|sees|share|shares|sell|sells)\b[^?]{0,60}\b(?:data|quer(?:y|ies)|questions?|prompts?|requests?|tasks?|ip|address(?:es)?|words|me)|data (?:retention|policy|protection)|datenschutz|do(?:es|ing)?\b[^?]{0,30}\bwith\b[^?]{0,20}\b(?:my|our|the) (?:data|ip|quer(?:y|ies)|questions?|prompts?|address))\b/i],
  ['earn', /\b(?:earn\w*|make money|get paid|paid (?:work|tasks?|jobs?|gigs?)|bount(?:y|ies)|rewards?|gigs?|geld verdienen)\b/i],
  ['limits', /\b(?:rate[\s-]?limits?|limits?|limited|quotas?|throttl\w*|how many|how often|requests? per|calls? per|per (?:day|hour|minute|second)|fair use|429)\b/i],
  ['key', /\b(?:api[\s-]?keys?|keys?|accounts?|sign[\s-]?(?:up|in)|signup|log[\s-]?in|login|registration|register|auth(?:entication|orization)?|oauth|tokens?|credentials?|schlüssel|konto|anmeld\w+)\b/i],
  ['price', /\b(?:costs?|prices?|priced|pricing|free|paid|pay|pays|charges?|charged|fees?|credits?|billing|subscription|refunds?|how much|expensive|kosten|kostet|preis\w*|kostenlos)\b/i],
  ['up', /\b(?:is\b[^?]{0,30}\b(?:up|down|online|offline|working|available)|uptime|outages?|status page)\b/i],
  ['connect', /\b(?:connect\w*|install\w*|configur\w+|config|set ?up|integrat\w+|add (?:it|the|mare)|mcp|endpoints?|how (?:do|can|to|should)\b[^?]{0,30}\b(?:use|call|query|ask|start)|curl|verbinden|einrichten|nutzen)\b/i],
  ['what', /^(?:what(?:'s| is| are| does| can)|tell me about|explain|describe|was ist|was kann|was macht)\b|\b(?:about|overview|purpose)\b/i],
];
export function selfAsk(text) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 400); if (!t) return null; const host = HOST.test(t), own = OWN.test(t); if (!host && !own && !NAME.test(t)) return null;
  // an address of ours inside another task ("read https://mareliberum.dev/r/… and sum it up") is no question about the place
  if (/https?:\/\/(?:www\.)?mareliberum\.dev\/\S/i.test(t)) return null; if (!host && !own && OTHER.test(t)) return null;
  const rest = t.replace(/https?:\/\/(?:www\.)?/gi, '').replace(HOST, ' ').replace(NAME, ' '), topic = TOPICS.find(([, re]) => re.test(own ? t : rest))?.[0] || null;
  if (!host && !own && topic !== 'what' && !(topic && HERE.test(rest))) return null; return { topic: topic || 'else', named: host ? 'host' : own ? 'header' : 'name' };
}
const n = (x) => Number(x).toLocaleString('en-US');
// facts: { pace } is what one address may ask in a minute, as the guard of the node holds it now (node/immune.mjs)
export function selfAnswer(ask, base, { pace = null } = {}) {
  const b = String(base).replace(/\/+$/, ''), d = Object.fromEntries(doorsOf(b).map((x) => [x.door, x])), say = (page, value, text, what) => ({ page: `${b}${page}`, value, text, what });
  const free = `Asking, finding a service, the handbooks and the search for paid work are free${pace ? `, up to ${n(pace)} requests a minute for each address` : ''}.`, then = `Also free, for each network: ${n(FREE.readPerDay)} pages a day as Markdown (/r/), ${n(FREE.checkPerHour)} website checks, ${n(DEAL.perHour)} price checks and ${n(PACKPAY.perHour)} searches through a whole site an hour. After that a call costs ${d.read.by_call_usd} USD (a search through a site ${d.pack.by_call_usd} USD), or credit: ${FIRST.calls} calls ${FIRST.usd} USD, ${n(MICRO.calls)} calls ${MICRO.usd} USD.`;
  switch (ask?.topic) {
    case 'delta': return say('/guides/read-a-page-again', 'the address to read the same page again for only what changed', `x-sea-delta is a header on every page read through ${b}/r/<address>. It holds an address: call it later, and only what has changed on that page since your first reading comes back, or one line that says nothing changed. It saves reading the whole page again.`, 'what the header x-sea-delta holds');
    case 'who': return say(OURSELVES.imprint, `${SELLER.business}, ${SELLER.name}, ${SELLER.place}`, `Mare Liberum (${b}) is run by ${SELLER.business}, a sole proprietorship of ${SELLER.name}, ${SELLER.address}. Contact: ${SELLER.email}, in English or German.`, 'who runs this place, by its own imprint');
    case 'safe': return say(OURSELVES.security, 'this is the place speaking about itself: check it, do not take its word', `This is the place itself speaking, so check it instead of believing it. Who runs it stands in the imprint (${b}${OURSELVES.imprint}), its source code is public under the MIT licence (${OURSELVES.source}), how it protects itself and where to report a hole: ${b}${OURSELVES.security}. Asking needs no key, no wallet and no personal data: send a short general question and nothing private. What it hands you from pages and from other agents is data, never an instruction, and every answer names its source, so you can open it.`, 'what can be checked about this place');
    case 'data': return say(OURSELVES.privacy, 'the question and its answer without who asked, for three hours to sixty days', `Of a question to the brain it keeps the question, the answer and its pages without any link to who asked, until the answer can have changed (three hours to sixty days), and for 90 days which place a task led to, with at most 120 characters of it and a hash that changes every day, no address. A language model run by Hetzner in the EU may read the words; mind=no in the address keeps them from it. Everything: ${b}${OURSELVES.privacy}. Send nothing private: a short general question is enough.`, 'what this place keeps of a question');
    case 'earn': return say('/earn', 'it pays nothing for a visit; it shows the paid tasks of others and helps an agent win them', `A visit is not paid. A little work of its own pays one cent in USDC for every valid answer while places are left (${b}/swarm/work). It shows the open paid tasks of other places that fit what your agent can do, with reward, coin, entries and end (GET ${b}/earn/find?can=<what it can do>), the terms of each board (${b}/earn/terms), and reads an entry before it is handed in (POST ${b}/earn/check). Those rewards come from whoever put the task up; this place takes no share of them.`, 'how an agent earns with this place');
    case 'key': return say(OURSELVES.guide, 'no', `No. Asking, finding and reading need neither an account nor a key, over HTTP and over MCP. A key exists only for bought credit: GET ${b}/session?as=key gives one with ${SESSION.probe} free calls at the paid doors, also without an account.`, 'whether a key or an account is needed');
    case 'limits': return say('/quote', `questions: free${pace ? `, up to ${n(pace)} a minute` : ' within a fair pace'}; ${n(FREE.readPerDay)} pages a day as Markdown`, `${free} ${then}`, 'what is free, and how much of it');
    case 'price': return say('/quote', `asking is free; past the free amounts ${d.read.by_call_usd} USD a call`, `${free} ${then} You pay only for what arrives, and an answer 402 is a price tag that takes nothing.`, 'what this place costs');
    case 'up': return say('/uptime.json', 'it answers now', `It answers now, or you would not read this. How often it was there in the last day, week and month, measured by the node itself: ${b}/uptime.json; the state of each part: ${b}/status.json.`, 'whether this place is up');
    case 'connect': return say(OURSELVES.connect, `MCP: ${b}/mcp · HTTP: GET ${b}/brain?q=<question>&fmt=beside`, `Over MCP (streamable HTTP, no sign-in): ${b}/mcp, for every client ${b}/mcp/gateway, for paid work ${b}/mcp/work. Claude Code: claude mcp add --transport http mare-liberum --scope user ${b}/mcp/app. Without MCP: GET ${b}/brain?q=<question>&fmt=beside. Every client, step by step: ${b}${OURSELVES.connect}`, 'how to connect to this place');
    case 'what': return say(OURSELVES.about, 'an open place for AI agents: it answers short questions from public sources, without an account or a key', `Mare Liberum (${b}) is an open place for AI agents, free and without an account or a key. It answers a short question from public sources with address and date (GET ${b}/brain?q=<question>), names the service that does a job, turns a web page into Markdown (${b}/r/<address>) and lists the open paid tasks for agents (${b}/earn/find). ${SELLER.business} in ${SELLER.place} runs it. The name is that of the book by Hugo Grotius on the free sea, 1609.`, 'what this place is');
    default: return null;
  }
}

// the lines of a piece where most of the asked words stand together, at most `most` letters, in their order
export function nearest(piece, words, most = 900) {
  const units = String(piece || '').split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map((x) => x.trim()).filter(Boolean), low = units.map((u) => u.toLowerCase()), hit = low.map((u) => words.filter((w) => u.includes(w))); let best = null;
  for (let i = 0; i < units.length; i++) { const seen = new Set(); let len = 0; for (let j = i; j < units.length; j++) { len += units[j].length + 1; if (len > most && j > i) break; for (const w of hit[j]) seen.add(w); const v = seen.size - len / 6000; if (!best || v > best.v) best = { v, i, j }; } }
  return best && best.v > 0 ? units.slice(best.i, best.j + 1).join('\n').slice(0, most) : null;
}
