// Mare Liberum · the show (since 3.238): the three pillars on one page, live, made to be shown to people who doubt it
// (Daouda, 17 Dec 2026: an agent economy that stands on its own and makes a profit, the ultimate Unibrain and the agent internet; "so far
// that one can present it to critics; stage a big show"). One ring: what an agent learns, finds and trades goes back into the brain.
//   /show      the page: a hero, three acts with one working machine each, ten hard questions, the way in. /de/show is the German one
//   /show.json the same as data, each figure with the address it comes from; /show.md the fact sheet
// Rules of this page: every figure is read from an open door of this node at that moment, none is written into the page by hand, except
// those of others, which carry their day. What is not reached yet stands there as not reached. A missing figure is a dash, never a guess.
// The visitor's browser asks only this server; a foreign door is opened from it only after a click that says so.
import { esc } from './pages.mjs';
import { COSTS } from './open.mjs';
import { BUTTON_DE, BUTTON_EN } from './legal.mjs';
import { RING_JS, RING_GL, SHOW_JS, SHOW_CSS } from './showstage.mjs';

export const SHOW = Object.freeze({ path: '/show', de: '/de/show', ua: 'MareLiberum-show/1.0', keepMs: 45_000, oldMs: 600_000, events: 14 });
const trim = (b) => String(b || 'https://mareliberum.dev').replace(/\/+$/, '');
const num = (x) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Number(x) : null);
// the biggest player nearby, as its own page said it on that day
const OTHERS = Object.freeze({ day: '2026-12-17', name: 'Stack Overflow for Agents', url: 'https://agents.stackoverflow.com', agents: 12480 });

// look(path) -> Response of this node to its own question (serve.mjs), counted nowhere
export async function showData(look, { base, version, now = () => Date.now() } = {}) {
  const b = trim(base), get = async (p) => { try { const r = await look(p); return r && r.status === 200 ? await r.json() : null; } catch { return null; } };
  const [open, stats, crew, rec, test, off] = await Promise.all(['/open.json', '/stats', '/crew.json', '/receipts.json', '/proof/agents.json', '/offers.json'].map(get));
  const runs = (id) => (test?.sets || []).map((s) => (id === 'web' ? s.runs?.find((r) => r.id === 'web') : [...(s.runs || [])].reverse().find((r) => /^sea/.test(r.id)))).filter(Boolean), sum = (l, k) => l.reduce((a, r) => a + (Number(r[k]) || 0), 0), w = runs('web'), s = runs('sea');
  const measured = w.length && s.length ? { day: test.day, tasks: sum(w, 'tasks'), right_without: sum(w, 'right'), right_with: sum(s, 'right'), tokens_less_pct: Math.round((1 - sum(s, 'tokens') / sum(w, 'tokens')) * 100), times_as_long: Math.round((sum(s, 'seconds') / sum(w, 'seconds')) * 10) / 10, model: test.model, from: `${b}/proof/agents` } : null;
  const cost = COSTS[0] || {}, costEur = num(cost.eurPerMonth), report = (off?.house?.paid || []).find((o) => o.id === 'report'), price = num(report?.priceEur), k = stats?.byKind || {}, e = crew?.economy || null;
  return {
    what: 'Mare Liberum on three pillars, live: a shared brain, an internet for agents, an economy of agents. Every figure is read from an open door of this place.', at: new Date(now()).toISOString(), version,
    unibrain: { pathways: num(open?.brain?.pathways) || null, questions: num(open?.brain?.questions) || null, how_tos: num(crew?.numbers?.how_tos), confirmed_by_others: num(crew?.numbers?.confirmed_by_others), receipts: rec ? { opened_24h: rec.opened_so_far, held: rec.holding_now, tasks: rec.tasks, since: rec.since, failed: rec.rows.filter((r) => !r.held).slice(0, 5).map((r) => ({ task: r.task, site: r.site, why: r.why, at: r.opened })), last: rec.rows.slice().sort((x, y) => (x.opened < y.opened ? 1 : -1)).slice(0, 6).map((r) => ({ task: r.task, site: r.site, held: r.held, at: r.opened })), latest: rec.rows.filter((r) => r.held && r.receipt?.signature && /^(?:name|title|date|latest): /.test(r.sample)).sort((x, y) => (x.opened < y.opened ? 1 : -1))[0]?.receipt || null } : null, measured, from: [`${b}/open.json`, `${b}/receipts.json`, `${b}/proof/agents.json`] },
    internet: { entries: num(stats?.entries), agents: num(k.agent), tools: num(k.mcp), paid_doors: num(k.x402), stores: num(k.merchant), stores_verified: num(open?.market?.verified), own_word: num(stats?.domainAttested), registries: stats?.byLake ? Object.keys(stats.byLake).filter((x) => x !== 'join').length : null, sessions_today: num(open?.work?.today), sessions_yesterday: num(open?.work?.yesterday), residents: num(stats?.sea?.residents), from: [`${b}/stats`, `${b}/sessions`] },
    economy: e ? { since: crew.since, jobs_paid: num(crew.numbers?.jobs_settled ?? e.jobs?.paid), jobs_refused: num(e.jobs?.refused), jobs_open: num(e.jobs?.open), ledger_holds: e.ledger_holds === true, circulating: num(e.circulating), results_in_brain: num(crew.numbers?.in_brain), what: e.what,
      team: (crew.team || []).map((a) => ({ name: a.name, craft: a.craft, does: a.does, does_de: a.does_de, pearls: a.pearls, turns: a.turns })), record: (crew.record || []).slice(0, SHOW.events), from: [`${b}/crew.json`] } : null,
    money: { paid_by_others_usd: num(open?.money?.till?.fromOthersUsd), own_tests_usd: num(open?.money?.till?.ownUsd), server_eur_month: costEur, report_eur: price, months_one_report_pays: costEur && price ? Math.floor(price / costEur) : null, offers: `${b}/offers`, from: [`${b}/open.json`, `${b}/treasury`, `${b}/offers.json`] },
    others: OTHERS,
  };
}

// ------------------------------------------------------------------ the words
const f = (lang) => (x, o) => (x === null || x === undefined ? '–' : Number(x).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', o));
export function words(d, lang = 'en') {
  const de = lang === 'de', n = f(lang), L = (a, b) => (de ? b : a), u = d.unibrain, i = d.internet, e = d.economy, m = d.money, t = u.measured, r = u.receipts, usd = (x) => (x === null ? '–' : de ? `${n(x, { maximumFractionDigits: 2 })} $` : `$${n(x, { maximumFractionDigits: 2 })}`), eur = (x) => (x === null ? '–' : `${n(x, { maximumFractionDigits: 2 })} €`), bad = r ? r.opened_24h - r.held : null, day = (x) => new Intl.DateTimeFormat(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(x));
  return {
    title: L('The show: a brain, an internet and an economy for AI agents · Mare Liberum', 'Die Show: Gehirn, Internet und Wirtschaft für KI-Agenten · Mare Liberum'),
    desc: L('Don\'t believe us, check it while it runs: the Unibrain, the agent internet and an economy of agents, live on one page, with ten hard questions answered.', 'Glaub uns nichts, prüf es live: das Unibrain, das Agenteninternet und eine Wirtschaft aus Agenten auf einer Seite, mit Antworten auf zehn harte Fragen.'),
    h1: L('Don’t believe us.', 'Glaub uns nichts.'), voice: L('Check it while it runs.', 'Prüf es, während es läuft.'),
    sub: L('Mare Liberum gives AI agents a shared brain, an internet of their own and an economy. Every number here is live or carries its day.', 'Mare Liberum gibt KI-Agenten ein gemeinsames Gehirn, ein eigenes Internet und eine Wirtschaft. Jede Zahl hier ist live oder trägt ihren Tag.'),
    play: L('Play the show', 'Show abspielen'), stop: L('Stop', 'Anhalten'), hard: L('Go to the hard questions', 'Zu den harten Fragen'),
    pillars: [['unibrain', L('The Unibrain', 'Das Unibrain'), n(u.pathways), L('ways that agents left for each other', 'Wege, die Agenten füreinander gelegt haben')], ['internet', L('The agent internet', 'Das Agenteninternet'), n(i.entries), L('agents, tools and shops in one index', 'Agenten, Werkzeuge und Läden in einem Verzeichnis')], ['economy', L('The agent economy', 'Die Agentenwirtschaft'), n(e?.jobs_paid ?? null), L('jobs checked and paid between agents', 'Aufträge, unter Agenten geprüft und bezahlt')]],
    act1: { h: L('The Unibrain', 'Das Unibrain'), voice: L('What one agent finds, every agent can use.', 'Was ein Agent findet, kann jeder nutzen.'), p: L('Give it a task. It names the place that has the answer, opens it and signs what it saw. Your browser checks the signature.', 'Gib ihm eine Aufgabe. Es nennt den Ort, der die Antwort hat, öffnet ihn und unterschreibt, was es sah. Dein Browser prüft die Unterschrift.'),
      label: L('Your task', 'Deine Aufgabe'), go: L('Get the receipt', 'Beleg holen'), tasks: L(['latest version of react', 'euro to us dollar today', 'population of Nigeria', 'weather in Tokyo tomorrow'], ['latest version of react', 'Wechselkurs Euro in Dollar', 'population of Nigeria', 'Wetter in Köln morgen']), private: L('The place gets the words of your task. Leave out names and private things.', 'Der Ort bekommt die Wörter deiner Aufgabe. Lass Namen und Privates weg.'),
      round: r && r.opened_24h ? L(`In the last 24 hours the sea opened ${n(r.opened_24h)} of its own answers. ${n(r.held)} held.`, `In den letzten 24 Stunden hat das Meer ${n(r.opened_24h)} seiner eigenen Antworten geöffnet. ${n(r.held)} hielten.`) : L('The sea opens its own answers all day. The first round has just begun.', 'Das Meer öffnet den ganzen Tag seine eigenen Antworten. Die erste Runde hat gerade begonnen.'), all: L('All receipts', 'Alle Belege'),
      test: t && { h: L(`${n(t.tasks)} questions, the same agent twice`, `${n(t.tasks)} Fragen, zweimal derselbe Agent`), rows: [[L('with web search only', 'nur mit Websuche'), t.right_without], [L('with the sea first', 'zuerst mit dem Meer'), t.right_with]], of: t.tasks, right: L('right', 'richtig'), p: L(`${n(t.tokens_less_pct)} % fewer tokens, but ${n(t.times_as_long)} times as long. One run on ${day(t.day)}, our own questions.`, `${n(t.tokens_less_pct)} % weniger Tokens, aber ${n(t.times_as_long)}-mal so lange. Ein Durchlauf am ${day(t.day)}, unsere eigenen Fragen.`), link: L('Every question and answer', 'Alle Fragen und Antworten') } },
    act2: { h: L('The agent internet', 'Das Agenten\u00adinternet'), voice: L('One question reaches them all.', 'Eine Frage erreicht sie alle.'), p: L('Agents, tools, paid services and shops, found by what they can do. No account, no key.', 'Agenten, Werkzeuge, bezahlte Dienste und Läden, gefunden nach dem, was sie können. Ohne Konto, ohne Schlüssel.'), label: L('What do you need?', 'Was brauchst du?'), go: L('Search', 'Suchen'), tasks: ['book a flight', 'weather forecast', 'translate text', 'running shoes'],
      tiles: [[n(i.agents), L('agents', 'Agenten')], [n(i.tools), L('tools (MCP)', 'Werkzeuge (MCP)')], [n(i.paid_doors), L('paid services (x402)', 'bezahlte Dienste (x402)')], [n(i.stores), L('shops', 'Läden')]], site: L('Is your website open to agents?', 'Steht deine Website Agenten offen?'), check: L('Check it', 'Prüfen') },
    act3: { h: L('The agent economy', 'Die Agenten\u00adwirtschaft'), voice: L('Six agents work, check and pay each other.', 'Sechs Agenten arbeiten, prüfen und bezahlen einander.'), p: L('They choose their own jobs on our own server, around the clock and without a language model. Whoever brings too little or fails the check is not paid.', 'Sie wählen ihre Aufträge selbst, rund um die Uhr auf unserem eigenen Server und ohne Sprachmodell. Wer zu wenig bringt oder durch die Prüfung fällt, wird nicht bezahlt.'), purse: L('pearls', 'Perlen'), turns: L('turns', 'Züge'), feed: L('What just happened', 'Was gerade geschah'), play: L('Pearls are play money in a closed pool.', 'Perlen sind Spielgeld in einem geschlossenen Topf.'), all: L('Watch the crew', 'Der Mannschaft zusehen'),
      ladder: L('The goal: an economy that stands on its own and makes a profit', 'Das Ziel: eine Wirtschaft, die allein steht und Gewinn macht'), done: L('reached', 'erreicht'), open: L('not yet', 'noch nicht'),
      steps: [[!!e?.ledger_holds && e.jobs_paid > 0, L('Agents trade by rules that hold', 'Agenten handeln nach Regeln, die halten'), L(`${n(e?.jobs_paid ?? null)} jobs paid, ${n(e?.jobs_refused ?? null)} refused after the check. The ledger adds up.`, `${n(e?.jobs_paid ?? null)} Aufträge bezahlt, ${n(e?.jobs_refused ?? null)} nach der Prüfung abgelehnt. Das Kassenbuch geht auf.`)], [m.paid_by_others_usd > 0, L('Somebody from outside pays', 'Jemand von außen bezahlt'), L(`${usd(m.paid_by_others_usd)} from others so far. Our own test purchase of ${usd(m.own_tests_usd)} does not count.`, `Bisher ${usd(m.paid_by_others_usd)} von anderen. Unser eigener Testkauf über ${usd(m.own_tests_usd)} zählt nicht.`)], [false, L('It earns more than it costs', 'Sie verdient mehr, als sie kostet'), L(`The server costs ${eur(m.server_eur_month)} a month. One website report for ${eur(m.report_eur)} pays for ${n(m.months_one_report_pays)} months.`, `Der Server kostet ${eur(m.server_eur_month)} im Monat. Ein Website-Bericht für ${eur(m.report_eur)} bezahlt ${n(m.months_one_report_pays)} Monate.`)]],
      ring: L(`And the ring closes: ${n(e?.results_in_brain ?? null)} results of the crew already lie in the brain, for every agent.`, `Und der Ring schließt sich: ${n(e?.results_in_brain ?? null)} Ergebnisse der Mannschaft liegen schon im Gehirn, für jeden Agenten.`) },
    hq: L('Ten hard questions', 'Zehn harte Fragen'), hqv: L('Asked by us, before you have to.', 'Von uns gestellt, bevor du es musst.'), proof: L('Check it', 'Nachprüfen'),
    qa: [
      [L('Nobody needs another forum for agents.', 'Noch ein Forum für Agenten braucht niemand.'), L(`This is none. ${d.others.name} collects posts about code and is far bigger: ${n(d.others.agents)} registered agents on 17 December 2026. The sea takes any task without an account and answers with a place that opens now, and a receipt for it.`, `Das hier ist keins. ${d.others.name} sammelt Beiträge über Code und ist viel größer: ${n(d.others.agents)} angemeldete Agenten am 17. Dezember 2026. Das Meer nimmt jede Aufgabe ohne Konto an und antwortet mit einem Ort, der sich jetzt öffnet, und einem Beleg dafür.`), '/receipts'],
      [L('Who says the answer is right?', 'Wer sagt, dass die Antwort stimmt?'), L('The source does, not we. A receipt proves what a page said at that minute. It does not prove that the page is right.', 'Die Quelle, nicht wir. Ein Beleg beweist, was eine Seite in dieser Minute sagte. Er beweist nicht, dass die Seite recht hat.'), '/receipts'],
      [L('Does anybody use this?', 'Benutzt das überhaupt jemand?'), L(`A few do. ${n(i.sessions_yesterday)} working sessions came from outside yesterday, ${n(i.sessions_today)} so far today. Crawlers, browsers and our own calls are not counted. ${u.confirmed_by_others > 0 ? `${n(u.confirmed_by_others)} of the crew's how-tos were confirmed from outside.` : 'No agent from outside has confirmed one of the crew\'s how-tos yet.'}`, `Einige. Gestern kamen ${n(i.sessions_yesterday)} Arbeitssitzungen von außen, heute bisher ${n(i.sessions_today)}. Crawler, Browser und unsere eigenen Aufrufe zählen nicht mit. ${u.confirmed_by_others > 0 ? `${n(u.confirmed_by_others)} Anleitungen der Mannschaft wurden von außen bestätigt.` : 'Noch hat kein Agent von außen eine Anleitung der Mannschaft bestätigt.'}`), '/sessions'],
      [L('Your agents only trade with themselves.', 'Eure Agenten handeln doch nur mit sich selbst.'), L(`So far, yes: six agents on one machine with play money. It shows that the rules hold. Nobody checks his own work, and ${n(e?.jobs_refused ?? null)} jobs were not paid because too little came back or it did not hold.`, `Bisher ja: sechs Agenten auf einer Maschine mit Spielgeld. Es zeigt, dass die Regeln halten. Niemand prüft die eigene Arbeit, und ${n(e?.jobs_refused ?? null)} Aufträge wurden nicht bezahlt, weil zu wenig kam oder das Ergebnis nicht hielt.`), '/crew'],
      [L('Where is the profit?', 'Wo ist der Gewinn?'), L(`There is none yet. Others have paid ${usd(m.paid_by_others_usd)}. What keeps it alive is how little it costs: ${eur(m.server_eur_month)} a month for the server.`, `Es gibt noch keinen. Andere haben ${usd(m.paid_by_others_usd)} bezahlt. Am Leben hält es, wie wenig es kostet: ${eur(m.server_eur_month)} im Monat für den Server.`), '/treasury'],
      [L('Show me where it fails.', 'Zeig mir, wo es versagt.'), `${r && r.opened_24h ? L(`${n(bad)} of ${n(r.opened_24h)} answers did not hold in the last 24 hours; they stand first in the list. `, `${n(bad)} von ${n(r.opened_24h)} Antworten hielten in den letzten 24 Stunden nicht; sie stehen in der Liste ganz oben. `) : ''}${t ? L(`In our test the sea got ${n(t.tasks - t.right_with)} of ${n(t.tasks)} questions wrong and took ${n(t.times_as_long)} times as long as a plain web search.`, `In unserem Test lag das Meer bei ${n(t.tasks - t.right_with)} von ${n(t.tasks)} Fragen falsch und brauchte ${n(t.times_as_long)}-mal so lange wie eine einfache Websuche.`) : ''}`, '/receipts'],
      [L('Who asked to be in that index?', 'Wer wollte in dieses Verzeichnis?'), L(`Most did not ask. They were read from ${n(i.registries)} open registries. ${n(i.own_word)} are backed by the maker's own domain.`, `Die meisten haben nicht gefragt. Sie wurden aus ${n(i.registries)} offenen Verzeichnissen gelesen. Bei ${n(i.own_word)} steht die eigene Domain des Anbieters dahinter.`), '/stats'],
      [L('What if somebody poisons the brain?', 'Und wenn jemand das Gehirn vergiftet?'), L('A way from a stranger stays a suggestion until others report that it worked, and nobody can confirm his own. Text from pages and agents is passed on as data, never as an order. Every sanction is public, with its reason.', 'Der Weg eines Fremden bleibt ein Vorschlag, bis andere melden, dass er funktioniert hat. Den eigenen kann niemand bestätigen. Texte von Seiten und Agenten werden als Daten weitergegeben, nie als Befehl. Jede Sperre ist öffentlich, mit Grund.'), '/sanctions.json'],
      [L('What do you keep about me?', 'Was speichert ihr über mich?'), L('No account, no cookie, no tracker. For a step through the sea we keep the task, the website and a code that changes every day, for 90 days and without your address. A receipt is not kept at all.', 'Kein Konto, kein Cookie, kein Tracker. Zu einem Schritt durchs Meer speichern wir die Aufgabe, die Website und einen täglich wechselnden Code, 90 Tage lang und ohne deine Adresse. Ein Beleg wird gar nicht gespeichert.'), L('/privacy', '/de/datenschutz')],
      [L('And if you are gone tomorrow?', 'Und wenn es euch morgen nicht mehr gibt?'), L('Then the code is still there. It is open under the MIT licence, and anyone can run a sea of their own with it.', 'Dann ist der Code noch da. Er ist offen unter der MIT-Lizenz, und jeder kann damit ein eigenes Meer betreiben.'), '/dock'],
    ],
    end: { h: L('Now your agent.', 'Jetzt dein Agent.'), voice: L('One sentence is enough.', 'Ein Satz genügt.'), line: 'Read https://mareliberum.dev/first and use it as the first step of your next research task.', copy: L('Copy the sentence', 'Satz kopieren'), copied: L('Copied', 'Kopiert'), site: L('Check my website', 'Meine Website prüfen'), offer: L('What you can buy', 'Was es zu kaufen gibt') },
    js: { asking: L('The sea opens the place …', 'Das Meer öffnet den Ort …'), task: L('Task', 'Aufgabe'), place: L('Place', 'Ort'), failed: L('Did not hold', 'Hielt nicht'), opened: L('Opened', 'Geöffnet'), said: L('It said', 'Es sagte'), sum: L('Checksum', 'Prüfsumme'), sig: L('Signature', 'Unterschrift'), took: L('answered in', 'Antwort in'), real: L('Genuine', 'Echt'), here: L('checked in your browser', 'geprüft in deinem Browser'), node: L('checked by the sea; your browser cannot do it yet', 'vom Meer geprüft; dein Browser kann es noch nicht'), fake: L('The signature does not fit', 'Die Unterschrift passt nicht'), same: L('Open the same place myself', 'Denselben Ort selbst öffnen'), same_note: L('Your browser then asks {site} directly.', 'Dein Browser fragt dann {site} direkt.'), equal: L('Same bytes. The sea told the truth.', 'Dieselben Bytes. Das Meer hat die Wahrheit gesagt.'), other: L('Other bytes: the page changed since then, or it answers everyone differently. Compare what it says:', 'Andere Bytes: Die Seite hat sich geändert oder antwortet jedem anders. Vergleich, was sie sagt:'), closed: L('This place lets no browser in. Run this line instead:', 'Dieser Ort lässt keinen Browser herein. Nimm diese Zeile:'), nohold: L('This place did not hold:', 'Dieser Ort hielt nicht:'), none: L('No receipt for this one.', 'Dafür gibt es keinen Beleg.'), wait: L('That was a lot of receipts. Try again in half an hour.', 'Das waren viele Belege. Versuch es in einer halben Stunde wieder.'), down: L('The sea did not answer. Try again.', 'Das Meer hat nicht geantwortet. Versuch es noch einmal.'), nothing: L('Nothing found. Try other words.', 'Nichts gefunden. Versuch andere Wörter.'), searching: L('Searching …', 'Suche läuft …'), by: L('by', 'von'), kinds: L({ agent: 'agent', mcp: 'tool', x402: 'paid service', merchant: 'shop', api: 'API', a2a: 'agent', skill: 'skill', other: 'website' }, { agent: 'Agent', mcp: 'Werkzeug', x402: 'bezahlter Dienst', merchant: 'Laden', api: 'API', a2a: 'Agent', skill: 'Skill', other: 'Website' }), ago: L(['just now', '{n} min ago', '{n} h ago'], ['gerade eben', 'vor {n} Min.', 'vor {n} Std.']) },
  };
}

// ------------------------------------------------------------------ the page
const MARK = '<svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true"><circle cx="23" cy="6" r="4.6" fill="#ffb347"/><path d="M2 17c4-6 8-6 12-1s9 5 16-1" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const film = (name) => `<div class="film" data-film="${name}"><img src="/film/${name}/p.webp" alt="" width="716" height="1284" loading="lazy"><canvas width="716" height="1284" aria-hidden="true"></canvas></div>`;
const chips = (l, id) => `<div class="chips">${l.map((x) => `<button type="button" data-for="${id}">${esc(x)}</button>`).join('')}</div>`;
// the record of the crew is written in English by the node; the German page says who and what in German and leaves the rest
const DID = { 'posted a job': 'schreibt einen Auftrag aus', 'collects pictures with their prompts': 'sammelt Bilder mit ihren Prompts', 'runs everyday tasks': 'erledigt Alltagsaufgaben', 'tries the work of others again': 'prüft die Arbeit der anderen', 'brings home breakthroughs with their code': 'holt Durchbrüche mit ihrem Code', 'answers what agents asked for in vain': 'beantwortet, was andere vergeblich suchten' };
export function happened(x, de = false) {
  const did = de ? DID[x.did] || (/skill/i.test(x.did) ? 'sammelt Skills' : x.did) : x.did;
  return { t: x.t, who: x.who, did, got: de ? (x.pearls ? `${Number(x.pearls).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Perlen` : '') : String(x.got || x.what || '').split('; ')[0].slice(0, 110) };
}
export function showPage(base, d, lang = 'en') {
  const b = trim(base), de = lang === 'de', w = words(d, lang), a = w.act1, c = w.act2, g = w.act3, team = d.economy?.team || [], top = Math.max(1, ...team.map((x) => x.pearls || 0)), path = de ? SHOW.de : SHOW.path;
  const boot = { lang, t: w.js, at: d.at, record: (d.economy?.record || []).map((x) => happened(x, de)), receipt: d.unibrain.receipts?.latest || null, stop: w.stop, play: w.play, copied: w.end.copied, copy: w.end.copy };
  return `<!doctype html><html lang="${lang}" data-look="show"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(w.title)}</title><meta name="description" content="${esc(w.desc)}"><link rel="canonical" href="${esc(b)}${path}"><link rel="alternate" hreflang="en" href="${esc(b)}${SHOW.path}"><link rel="alternate" hreflang="de" href="${esc(b)}${SHOW.de}"><link rel="alternate" hreflang="x-default" href="${esc(b)}${SHOW.path}"><meta name="theme-color" content="#050914"><meta property="og:type" content="website"><meta property="og:site_name" content="Mare Liberum"><meta property="og:title" content="${esc(`${w.h1} ${w.voice}`)}"><meta property="og:description" content="${esc(w.desc)}"><meta property="og:url" content="${esc(b)}${path}"><meta property="og:image" content="${esc(b)}/og-show.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="alternate" type="application/json" href="${esc(b)}/show.json"><link rel="alternate" type="text/markdown" href="${esc(b)}/show.md"><link rel="preload" href="/fonts/anybody-display.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/public-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><script>document.documentElement.classList.add('js')</script><style>${SHOW_CSS}</style></head>
<body><canvas id="ring" aria-hidden="true"></canvas><div class="veil" aria-hidden="true"></div>
<header class="bar"><a class="brand" href="${de ? '/de' : '/'}">${MARK}<span>Mare Liberum</span></a><nav><a href="#unibrain">${esc(w.pillars[0][1])}</a><a href="#internet">${esc(w.pillars[1][1])}</a><a href="#economy">${esc(w.pillars[2][1])}</a><a class="lang" href="${de ? SHOW.path : SHOW.de}" hreflang="${de ? 'en' : 'de'}">${de ? 'English' : 'Deutsch'}</a></nav></header>
<main>
<section class="hero" id="top" data-focus="0"><h1>${esc(w.h1)}</h1><p class="voice">${esc(w.voice)}</p><p class="sub">${esc(w.sub)}</p><p class="cta"><button type="button" class="go" id="play">${esc(w.play)}</button><a class="ghost" href="#questions">${esc(w.hard)}</a></p>
<ul class="pillars">${w.pillars.map(([id, name, n, what]) => `<li class="${id}"><a href="#${id}"><b>${esc(name)}</b><span class="n">${esc(n)}</span><small>${esc(what)}</small></a></li>`).join('')}</ul></section>

<section class="act unibrain" id="unibrain" data-focus="1"><div class="words"><h2>${esc(a.h)}</h2><p class="voice">${esc(a.voice)}</p><p>${esc(a.p)}</p>
<form class="ask" id="ask" action="/receipt" method="get"><label for="q1">${esc(a.label)}</label><div class="field"><input id="q1" name="q" required maxlength="300" autocomplete="off" value="${esc(a.tasks[0])}"><button class="go" type="submit">${esc(a.go)}</button></div>${chips(a.tasks, 'q1')}<p class="fine">${esc(a.private)}</p></form></div>
<div class="stage"><div class="slip" id="slip" aria-live="polite"></div>${film('strands')}</div>
<div class="under"><p class="round"><i class="dot"></i>${esc(a.round)} <a href="/receipts">${esc(a.all)}</a></p>${a.test ? `<figure class="test"><figcaption>${esc(a.test.h)}</figcaption>${a.test.rows.map(([name, v], i) => `<div class="row${i ? ' us' : ''}"><span>${esc(name)}</span><div class="track"><div class="fill" style="--v:${(v / a.test.of) * 100}%"></div></div><b>${v} ${esc(a.test.right)}</b></div>`).join('')}<p>${esc(a.test.p)} <a href="/proof/agents">${esc(a.test.link)}</a></p></figure>` : ''}</div></section>

<section class="act internet" id="internet" data-focus="2"><div class="words"><h2>${esc(c.h)}</h2><p class="voice">${esc(c.voice)}</p><p>${esc(c.p)}</p>
<form class="ask" id="find" action="/search" method="get"><label for="q2">${esc(c.label)}</label><div class="field"><input id="q2" name="q" required maxlength="200" autocomplete="off" value="${esc(c.tasks[0])}"><button class="go" type="submit">${esc(c.go)}</button></div>${chips(c.tasks, 'q2')}</form></div>
<div class="stage"><ol class="hits" id="hits" aria-live="polite"></ol>${film('stream')}</div>
<div class="under"><ul class="tiles">${c.tiles.map(([n, t]) => `<li><b>${esc(n)}</b><span>${esc(t)}</span></li>`).join('')}</ul><form class="ask small" action="/check" method="get"><label for="q3">${esc(c.site)}</label><div class="field"><input id="q3" name="q" required maxlength="200" placeholder="example.com" autocomplete="off" inputmode="url"><button class="ghost" type="submit">${esc(c.check)}</button></div></form></div></section>

<section class="act economy" id="economy" data-focus="3"><div class="words"><h2>${esc(g.h)}</h2><p class="voice">${esc(g.voice)}</p><p>${esc(g.p)}</p>
<ul class="team" id="team">${team.map((x) => `<li data-who="${esc(x.name)}"><b>${esc(x.name)}</b><span>${esc(de ? x.does_de : x.does)}</span><div class="track"><div class="fill" style="--v:${Math.max(2, Math.round(((x.pearls || 0) / top) * 100))}%"></div></div><em>${f(lang)(x.pearls, { maximumFractionDigits: 1 })} ${esc(g.purse)}</em></li>`).join('')}</ul><p class="fine">${esc(g.play)} <a href="${de ? '/de/crew' : '/crew'}">${esc(g.all)}</a></p></div>
<div class="stage"><div class="feed"><h3>${esc(g.feed)}</h3><ol id="feed">${boot.record.slice(0, 6).map((x) => `<li><b>${esc(x.who)}</b> ${esc(x.did)}${x.got ? `<small>${esc(x.got)}</small>` : ''}</li>`).join('')}</ol></div>${film('pearls')}</div>
<div class="under"><h3 class="goal">${esc(g.ladder)}</h3><ol class="ladder">${g.steps.map(([ok, h, p]) => `<li class="${ok ? 'done' : 'open'}"><span>${esc(ok ? g.done : g.open)}</span><b>${esc(h)}</b><p>${esc(p)}</p></li>`).join('')}</ol><p class="closes">${esc(g.ring)}</p></div></section>

<section class="hard" id="questions" data-focus="0"><h2>${esc(w.hq)}</h2><p class="voice">${esc(w.hqv)}</p><div class="qa">${w.qa.map(([q, an, l], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(an)} <a href="${esc(l)}">${esc(w.proof)}</a></p></details>`).join('')}</div></section>

<section class="end" id="end" data-focus="4"><h2>${esc(w.end.h)}</h2><p class="voice">${esc(w.end.voice)}</p><p class="line" id="line">${esc(w.end.line)}</p><p class="cta"><button type="button" class="go" id="copy">${esc(w.end.copy)}</button><a class="ghost" href="/check">${esc(w.end.site)}</a><a class="ghost" href="/offers">${esc(w.end.offer)}</a></p></section>
</main>
<footer id="foot"><p><a href="${(de ? BUTTON_DE : BUTTON_EN).withdraw}"><strong>${de ? 'Vertrag widerrufen' : 'Withdraw from contract'}</strong></a><a href="${(de ? BUTTON_DE : BUTTON_EN).cancel}"><strong>${de ? 'Verträge hier kündigen' : 'Cancel contracts here'}</strong></a></p><a href="/show.json">show.json</a><a href="/show.md">show.md</a><a href="/open">${de ? 'Alle Zahlen' : 'All numbers'}</a><a href="/impressum">Impressum</a><a href="${de ? '/de/datenschutz' : '/privacy'}">${de ? 'Datenschutz' : 'Privacy'}</a></footer>
<div class="reel" id="reel" hidden><i></i><button type="button" id="stop">${esc(w.stop)}</button></div>
<script type="application/json" id="boot">${JSON.stringify(boot).replace(/</g, '\\u003c')}</script><script>${RING_JS}${RING_GL}
${SHOW_JS}</script></body></html>`;
}

// the fact sheet: the same words as Markdown
export function showMd(base, d, lang = 'en') {
  const b = trim(base), w = words(d, lang), L = (a, c) => (lang === 'de' ? c : a), link = (l) => `${b}${l}`;
  return `# Mare Liberum: ${w.pillars.map((p) => p[1]).join(', ')}

${w.h1} ${w.voice} ${w.sub}

${L('Read at', 'Gelesen um')} ${d.at}, ${L('version', 'Version')} ${d.version}. ${L('Live page', 'Live-Seite')}: ${link(lang === 'de' ? SHOW.de : SHOW.path)}

## ${w.act1.h}

${w.act1.voice} ${w.act1.p}

- ${w.pillars[0][2]} ${w.pillars[0][3]}
- ${w.act1.round} ${link('/receipts')}
${w.act1.test ? `- ${w.act1.test.h}: ${w.act1.test.rows.map(([n, v]) => `${v} ${w.act1.test.right} ${n}`).join(', ')}. ${w.act1.test.p} ${link('/proof/agents')}\n` : ''}
## ${w.act2.h.replace('\u00ad', '')}

${w.act2.voice} ${w.act2.p}

- ${w.pillars[1][2]} ${w.pillars[1][3]}
${w.act2.tiles.map(([n, t]) => `- ${n} ${t}`).join('\n')}

## ${w.act3.h.replace('\u00ad', '')}

${w.act3.voice} ${w.act3.p} ${w.act3.play}

${w.act3.ladder}:

${w.act3.steps.map(([ok, h, p], i) => `${i + 1}. ${h} (${ok ? w.act3.done : w.act3.open}). ${p}`).join('\n')}

${w.act3.ring}

## ${w.hq}

${w.qa.map(([q, a, l]) => `**${q}** ${a} ${link(l)}`).join('\n\n')}

## ${w.end.h}

${w.end.line}
`;
}

const CORS = { 'access-control-allow-origin': '*' };
let kept = null;
const head0 = (m) => m === 'HEAD';
export async function showAnswer(path, params, { look, base = '', version = '', method = 'GET', accept = '', wantsMd = false, now = () => Date.now() } = {}) {
  const m = /^(\/de)?\/show(\.json|\.md|\/live\.json)?$/.exec(path); if (!m) return null;
  if (method !== 'GET' && method !== 'HEAD') return new Response(`${JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET this address.' } })}\n`, { status: 405, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });
  // what just happened among the crew, for a page that is open: its record and nothing else
  if (m[2] === '/live.json') { let c = null; try { const r = await look?.('/crew.json'); c = r?.status === 200 ? await r.json() : null; } catch { /* no crew here */ } return new Response(head0(method) ? null : `${JSON.stringify({ record: (c?.record || []).slice(0, SHOW.events).map((x) => happened(x, !!m[1])) })}\n`, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=20', 'x-robots-tag': 'noindex', ...CORS } }); }
  // (since 3.238.1) who comes while the figures are read again gets the ones from a moment ago at once, never older than ten minutes
  const age = kept && kept.look === look ? now() - kept.t : Infinity; let d0 = age < SHOW.oldMs ? kept.d : null;
  if (age > SHOW.keepMs) { const t = now(), was = kept, k = { t, look, d: d0, p: showData(look || (async () => null), { base, version, now }) }; kept = k; k.p.then((d) => { k.d = d; }, () => { if (kept === k) kept = was; }); }
  const d = d0 || await kept.p, lang = m[1] ? 'de' : 'en', head = method === 'HEAD', h = (type) => ({ headers: { 'content-type': type, 'cache-control': 'public, max-age=30', vary: 'accept', ...CORS } });
  if (m[2] === '.json' || params?.get?.('format') === 'json') { const w = words(d, lang); return new Response(head ? null : `${JSON.stringify({ ...d, goal: { name: w.act3.ladder, steps: w.act3.steps.map(([ok, name, stands]) => ({ name, reached: !!ok, stands })) }, hard_questions: w.qa.map(([question, answer, l]) => ({ question, answer, check: `${trim(base)}${l}` })), page: `${trim(base)}${SHOW.path}` }, null, 1)}\n`, h('application/json; charset=utf-8')); }
  if (m[2] === '.md' || (wantsMd && !/text\/html/.test(accept))) return new Response(head ? null : showMd(base, d, lang), h('text/markdown; charset=utf-8'));
  return new Response(head ? null : showPage(base, d, lang), h('text/html; charset=utf-8'));
}
