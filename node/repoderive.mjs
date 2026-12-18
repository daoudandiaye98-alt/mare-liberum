// Mare Liberum · what a repository does, told from its own short words (since 3.240): the name, the line its owner wrote, its topics
// and the first lines of its README become words with a weight and functions of the chart (tools/goldmine/functions.txt). The same
// hand sorts the great pack (tools/goldmine/pack.mjs) and what is new this month (node/repocrew.mjs).
import { cutWords, termsOf } from './repowords.mjs';

export const WEIGHT = Object.freeze({ name: 1, topics: .62, about: .8, lead: .48, read: .42, fn: .5 });
export const readFunctions = (text) => String(text).split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [group, id, label, ph] = l.split(' | '); return { group, id, label, phrases: ph.split(',').map((x) => x.trim()).filter(Boolean) }; });
const split = (name) => name.replace(/([a-z])([A-Z])/g, '$1 $2');
export const isList = (r) => /\bawesome\b/i.test(r.name) || r.topics.includes('awesome-list') || r.topics.includes('awesome') || /^(?:a |an |the )?(?:curated |collection of|list of|awesome )/i.test(r.does) || /\b(?:curated list|collection of (?:awesome|resources|links))\b/i.test(r.does);
export const isCourse = (r) => /\b(?:tutorials?|courses?|roadmap|interview|cheat ?sheets?|learn(?:ing)? resources|handbook|curriculum|exercises|book)\b/i.test(`${r.does} ${r.topics.join(' ')}`) && !/\b(?:app|tool|server|library|manager)\b/i.test(r.does);
export function sorter(FN) {
  const byFirst = new Map(), awesome = FN.findIndex((f) => f.id === 'awesome');
  FN.forEach((f, i) => f.phrases.forEach((p) => { const w = cutWords(p); if (w.length) (byFirst.get(w[0]) || byFirst.set(w[0], []).get(w[0])).push([i, w]); }));
  // a phrase counts where it stands word for word (the endings are off); a topic counts when it is the whole phrase
  const named = (words, w, acc, whole) => { for (let i = 0; i < words.length; i++) for (const [fi, p] of byFirst.get(words[i]) || []) { let ok = !whole || p.length === words.length; for (let k = 1; ok && k < p.length; k++) if (words[i + k] !== p[k]) ok = false; if (ok) acc.set(fi, (acc.get(fi) || 0) + w * (p.length > 1 ? 1.25 : .7)); } };
  // r: {owner, name, does, topics, lead}
  return (r) => {
    const aw = cutWords(r.does), terms = new Map(), add = (w, v) => { if (v > (terms.get(w) || 0)) terms.set(w, v); }, len = Math.max(.72, Math.min(1.15, 1.15 - aw.length / 90)), list = isList(r), course = isCourse(r);
    for (const [w] of termsOf(split(r.name))) add(w, WEIGHT.name * (w.includes('_') ? 1 : .95)); add(r.name.toLowerCase(), 1); add(r.owner.toLowerCase(), .45);
    for (const t of r.topics) { const tw = cutWords(t); for (const w of tw) add(w, WEIGHT.topics * (tw.length > 2 ? .85 : 1)); for (let i = 1; i < tw.length; i++) add(`${tw[i - 1]}_${tw[i]}`, WEIGHT.topics * 1.1); }
    for (const [w, c] of termsOf(r.does)) add(w, Math.min(1, WEIGHT.about * len * (c > 1 ? 1.12 : 1)));
    for (const [w, c] of termsOf(r.lead || '')) if (!terms.has(w)) add(w, WEIGHT.lead * (c > 1 ? 1.2 : 1)); else terms.set(w, Math.min(1, terms.get(w) + .08));
    const acc = new Map(); for (const t of r.topics) named(cutWords(t), 2.2, acc, true); named(aw, 3, acc, false); named(cutWords(split(r.name)), 2, acc, false); 
    // what only the README says counts where the owner's own line and topics say nothing
    const said = new Map(), bare = !acc.size; named(cutWords(r.lead || ''), 1, said, false); for (const [i, s] of said) if (bare || acc.has(i)) acc.set(i, (acc.get(i) || 0) + s);
    let fs = [...acc].filter(([, s]) => s >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (list) fs = [[awesome, 9], ...fs.filter(([i]) => i !== awesome).slice(0, 2)]; else { fs = fs.filter(([i]) => i !== awesome); const m = fs[0]?.[1] || 0; fs = fs.filter(([, s]) => s >= .4 * m).slice(0, 4); }
    const top = fs[0]?.[1] || 1; for (const [i, s] of fs) { add(`fn:${FN[i].id}`, Math.min(1, (list || course ? .3 : 1) * (.45 + .55 * Math.min(1, s / 6)) * (.6 + .4 * s / top))); for (const w of cutWords(FN[i].label)) if (!terms.has(w)) add(w, WEIGHT.fn * .7); }
    return { terms, functions: fs.map(([i]) => i), list, course };
  };
}
// how known and alive a repository is, 0 to 1
export function priorOf({ stars, week = 0, ageDays = 0, sure = false, archived = false, list = false, course = false }) {
  return Math.max(0, Math.min(1, (Math.log10(Math.max(stars, 1)) - 2) / 3.1 * .78 + (week ? Math.min(.16, Math.log10(week + 1) / 45) : 0) + (ageDays < 120 ? .08 : ageDays < 400 ? .04 : ageDays > 1100 ? -.1 : 0) + (sure ? .05 : 0) - (archived ? .3 : 0) - (list ? .42 : 0) - (course ? .28 : 0)));
}
export const ROW = Object.freeze(['name', 'stars', 'language', 'licence', 'does', 'pushed', 'created', 'functions', 'install', 'run', 'needs', 'care', 'agent', 'homepage', 'week', 'version', 'archived', 'paper']);
export const tidyLine = (s, n) => String(s || '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/:[a-z0-9_+-]+:/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
// what the chart does not lead to, however many stars it has: cracked or unlicensed programs, cheats, stolen films, tools made to
// harm others, and sexual content. Programs that test one's own defence stay; they are what a defender needs
const HARD = /\b(?:cracked(?! (?:researcher|engineer|dev))|crack(?=s? (?:for|of) )|keygens?|warez|(?:windows|office|idm) activators?|activators? (?:for|toolkit)|activation (?:scripts?|toolkit)|kms(?:pico| activat\w+)|activat\w+ office|bypass (?:license|paywalls?|captchas?)|aimbot|wall ?hack|game cheats?|mod menu|ddos attack|ddos tool|booter|stresser|phishing tool|phishing tools|carding|account (?:generator|creator|cracker)|fake (?:likes|followers|views)|view ?bot|(?:sms|call|email) (?:and call )?bomber|hentai|e-hentai|deep ?nude|undress\w*|onlyfans|pirated|iptv|captcha solver|automated captcha|stream and download any movie|reset trial)\b|外挂|破解|色情|成人内容|成人视频|刷粉|刷赞|直播源|激活/i;
// words that name a danger as often as the guard against it: they count only where no guard speaks
const SOFT = /\b(?:stealer|key ?logger|botnet|ransomware|spyware|rootkits?|remote access trojan|nsfw|porn\w*|nudes?|doxx?ing|spammer)\b/i, GUARD = /\b(?:detect\w*|block\w*|protect\w*|prevent\w*|defen\w*|scan\w*|filter\w*|classif\w*|remov\w*|anti|against|check\w*|monitor\w*|analy\w*|hosts|security|research|sourc\w* code for)\b/i, TAGS = /^(?:nsfw|hentai|piracy|iptv|game-cheat|aimbot|activator|kms|warez|crack|keygen|adult-content|porn)$/i;
export const unwanted = (name, does, topics = []) => { const n = String(name).split('/').pop().replace(/[-_]/g, ' '), d = String(does || ''); return HARD.test(n) || HARD.test(d) || ((SOFT.test(n) || SOFT.test(d) || topics.some((t) => TAGS.test(t))) && !GUARD.test(`${n} ${d}`)); };
