// Mare Liberum home page: one source, two outputs.
//   node homepage/build.mjs            builds both and says whether site/index.html is what the sources give
//   node homepage/build.mjs --write    also writes site/index.html and site/index.de.html (the pages the node serves)
//   (3.197) one source of the sea chart (src/chart.js) gives scene 3, the menu and the foot, in English and in German;
//   the German page is the same journey (src/page.de.html, its head in input/head.de.html), served at /de
//   dist/preview/index.html     self-contained (fonts inlined, a real snapshot baked in), for a look without the sea behind it
//   dist/production/index.html  the page of the node: its own fonts, live data, the node's server-side hooks intact
// The head of the page (title, canonical, Open Graph, structured data) is kept from site/index.html as it stands.
// The pages below the home page share one look (src/depth.css, depth.js, scenes.js; node/skin.mjs dresses them). The node
// answers for those three files itself, so the build writes them into node/skin-assets.mjs, with the same --write.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const rd = (f) => readFileSync(join(root, f), 'utf8');
const REPO = process.env.MARE_REPO || join(root, '..');
const PUBLIC = 'https://mareliberum.dev';
const R = new Function(rd('src/render.js') + '\nreturn R;')();
const CHART = new Function(rd('src/chart.js') + '\nreturn CHART;')();
const oldDe = (() => { try { return readFileSync(join(REPO, 'site/index.de.html'), 'utf8'); } catch { return ''; } })();
const snap = JSON.parse(rd('input/live.json'));
// (3.256) the bench figures the page states come from the claim registry, one set for the whole page
const CLAIMS = JSON.parse(readFileSync(join(REPO, 'config/content-claims.json'), 'utf8'));
const LEAN = CLAIMS.claims.find((c) => c.id === 'lean-bench-2026-12-11');
if (!LEAN) throw new Error('the claim registry lacks the bench of the home page');
const leanWords = (lang) => { const v = LEAN.values, n = (x) => Number(x).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), d = new Date(LEAN.evaluated_at + 'T00:00:00Z');
  const date = lang === 'de' ? `${d.getUTCDate()}. ${['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'][d.getUTCMonth()]} ${d.getUTCFullYear()}` : `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return { leanSea: n(v.sea), leanQ1: n(v.sea_q1), leanQ3: n(v.sea_q3), leanRaw: n(v.raw_page), leanTimes: n(v.times), leanTasks: n(v.tasks), leanRawTasks: n(v.raw_tasks), leanDate: date, leanSource: LEAN.public_path }; };
const old = readFileSync(join(REPO, 'site/index.html'), 'utf8');
// the paintings (site/film, laid out as public/film): the home page opens with one and paints its zones with others
const FILM = (() => { try { return JSON.parse(readFileSync(join(REPO, 'site/film/index.json'), 'utf8')); } catch { return null; } })();
const art = (scene, cls, lazy) => { const f = FILM?.films?.[scene]; if (!f) return ''; return `<div class="${cls} film" data-scene="${scene}" data-film="${f.n}" data-fv="${FILM.v}" style="--fy:${f.fy}%" aria-hidden="true"><img src="/film/${scene}/p.webp?v=${FILM.v}" alt="" width="716" height="1284"${lazy ? ' loading="lazy"' : ' fetchpriority="low"'} decoding="async"></div>`; };
const LAND = (old.match(/const LAND = '([0-9a-f]+)'/) || [])[1] || rd('input/land.txt').trim();
if (LAND.length !== 70 * 45) throw new Error('land grid: unexpected size ' + LAND.length);

// The four font files are the ones the node serves (site/fonts). Public Sans sets everything a visitor or an agent may
// bring and is the whole Latin file of Fontsource; the two display faces are cut down to what the page sets in them
// (tools/fonts.py writes them).
const FONTS = [
  ['Anybody', 'anybody-display.woff2', 'font-weight:800 900;font-stretch:50% 150%;font-style:normal'],
  ['Public Sans', 'public-sans-latin-wght-normal.woff2', 'font-weight:100 900;font-style:normal'],
  ['Public Sans', 'public-sans-latin-wght-italic.woff2', 'font-weight:100 900;font-style:italic'],
  ['EB Garamond', 'eb-garamond-voice-italic.woff2', 'font-weight:400 600;font-style:italic'],
];
const fontPath = (name) => join(REPO, 'site/fonts', name);
const face = (inline) => FONTS.map(([fam, name, d]) => `@font-face{font-family:"${fam}";src:url(${inline ? `data:font/woff2;base64,${readFileSync(fontPath(name)).toString('base64')}` : `/fonts/${name}`}) format("woff2");${d};font-display:swap}`).join('\n')
function look() {
  const css = rd('src/depth.css').replace('/*@FONTFACE*/', () => face(false)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n+/g, '\n').trim();
  const lean = (js) => js.split('\n').filter((l) => !/^\s*\/\//.test(l) && !/^\s*\/\* -{4,}.*-{4,} \*\/\s*$/.test(l)).join('\n').replace(/\n{2,}/g, '\n').trim();
  const scenes = lean(rd('src/scenes.js')), js0 = lean(rd('src/depth.js'));
  if (!js0.includes('/*@V*/')) throw new Error('depth.js: the place for the version is missing');
  const v = createHash('sha256').update(css).update(js0).update(scenes).digest('hex').slice(0, 10);
  return { css, scenes, js: js0.replace('/*@V*/', v), v };
}
const LOOK = look();

const safe = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
// what the preview carries of the sea: only what the page shows
const slim = (d) => ({ at: d.at, clock: d.clock, residents: d.residents, last24h: d.last24h, buoys: d.buoys, arena: d.arena, version: d.version, index: d.index,
  roles: d.roles, rolesYesterday: d.rolesYesterday, clients: (d.clients || []).slice(0, 8), web: d.web,
  brain: { ...d.brain, top: (d.brain?.top || []).slice(0, 6).map((p) => ({ title: p.title, to: p.to, go: p.go, task: p.task, strength: p.strength, walks: p.walks, worked: p.worked, failed: p.failed, checked: !!p.checked })) },
  geo: { cells: d.geo?.cells, countries: d.geo?.countries, days: d.geo?.days, since: d.geo?.since },
  feed: (d.feed || []).slice(0, 12).map((e) => ({ t: e.t, type: e.type, name: e.name, text: e.text })) });
const slimPath = (p) => ({ title: p.title, to: p.to, go: p.go, strength: p.strength, walks: p.walks, worked: p.worked, failed: p.failed, checked: !!p.checked, from: p.from });
const examples = () => { const brain = {}, check = {};
  for (const [q, f] of [['running shoes', 'brain-running-shoes.json'], ['find MCP servers for a task', 'brain-find-MCP-servers-for-a-t.json'], ['pay for an API call with stablecoins x402', 'brain-pay-for-an-API-call-with.json']]) { const b = JSON.parse(rd('input/' + f)); brain[q] = { paths: (b.paths || []).slice(0, 6).map(slimPath), places: (b.places || []).slice(0, 5).map(slimPath) }; }
  for (const [h, f] of [['wikipedia.org', 'check-wikipedia.json'], ['mareliberum.dev', 'check-mare.json']]) { const c = JSON.parse(rd('input/' + f)); check[h] = { host: c.host, reachable: c.reachable, at: c.at, score: c.score, grade: c.grade, agents: c.agents, parts: c.parts, note: c.note, cached: c.cached, offers: c.offers }; }
  return { brain, check }; };

// one centre per country (tools/centres.mjs, from Natural Earth): where a country lights up when the node knows nothing finer
const CC = rd('input/centres.txt').trim();
if (!/^([A-Z]{2}-?\d+,-?\d+;?)+$/.test(CC)) throw new Error('country centres: unexpected form');
const WAIT = 'Loading live data…';

// The waterline of the CSS sea: the wave the shader draws and the page script cuts the monument by, at its first moment,
// taken from the page script itself so there is one formula. Points in px from the left edge, 12 px apart, far enough for
// any screen; beyond that the line runs level.
// (3.34: the journey page draws no CSS sea, so the formula is only read where the stylesheet still asks for it)
const WAVE = (() => { if (!rd('src/style.css').includes('/*@WAVE*/')) return '';
  const waveAt = new Function('return ' + ((rd('src/app.js').match(/const waveAt = (\(x, t\) => [^;]+);/) || [])[1] || 'null'))();
  if (typeof waveAt !== 'function') throw new Error('the wave formula was not found in the page script');
  let p = ''; for (let x = 0; x <= 4008; x += 12) p += `${x}px ${(14 + waveAt(x, 0)).toFixed(1)}px,`; return p + 'max(100%,4008px) 14px,max(100%,4008px) 100%,0 100%'; })();

// The journey (3.34, "Die Reise"): seven scenes, each with its painting (site/film/<scene>/p.webp) and the colours at the
// painting's edges (top, middle, bottom; measured once from the files) that continue it where a wide screen shows more
// than the painting. The first is in the page; the script fetches the others after the page stands.
// (3.197) scene 3 is the sea chart: its painting is the chart (lanterns on the water, a compass on the ground)
const JOURNEY = [['home', '#799396', '#254249', '#091013'], ['sheet', '#0a1e26', '#090f15', '#0d1516'], ['strands', '#111a1d', '#0f1418', '#0b0d0d'], ['chart', '#709594', '#244248', '#161e1b'], ['sonar', '#0b1820', '#0a1821', '#0b1216'], ['pearls', '#081319', '#091119', '#0b1113'], ['harbour', '#9eaa9e', '#556356', '#0a1316']];
const plates = (B) => (FILM ? JOURNEY.map(([scene, a1, a2, a3], k) => { const f = FILM.films?.[scene]; if (!f) throw new Error(`the journey needs the painting ${scene}`); const src = `${B}/film/${scene}/p.webp?v=${FILM.v}`;
  return `  <div class="plate p${k}" style="--fy:${f.fy}%;--a1:${a1};--a2:${a2};--a3:${a3}"><img ${k ? `data-src="${src}"` : `src="${src}" fetchpriority="high"`} alt="" width="716" height="1284" decoding="async"></div>`; }).join('\n') : '');
// what the page carries of a source file: no comment lines, no indentation
const lean = (t) => t.split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.trim()).filter(Boolean).join('\n');
const leanCss = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');

// ---- the sea chart, drawn three times from one list: the menu, the scene, the foot
const pick = (x, lang) => (typeof x === 'string' ? x : x[lang]);
const LOC = { en: 'en-US', de: 'de-DE' };
const SHORT = { shore: { en: 'On land', de: 'An Land' }, log: { en: 'Logbook', de: 'Logbuch' } };
function chartParts(lang, B, num) {
  const m = (d) => Number(d.m).toLocaleString(LOC[lang]);
  const href = (h) => B + pick(h, lang);
  const line = (d) => d.line[lang].replace('{{index}}', `<b class="snd" data-k="index">${num('index')}</b>`);
  const a = ([h, name]) => `<li><a href="${href(h)}">${name[lang]}</a></li>`;
  const menu = `    <div class="plan-d">\n${CHART.depths.map((d) => `      <section class="pd ${d.c}"><p class="pd-h"><span>${m(d)} m · ${d.zone[lang]}</span>${d.verb[lang]}</p><p class="pd-l">${line(d)}</p><ul>${d.places.map(a).join('')}</ul></section>`).join('\n')}\n${[CHART.shore, CHART.log, CHART.read].map((g) => `      <section class="pd pd-x"><p class="pd-h">${g.title[lang]}</p><ul>${g.places.map(a).join('')}</ul></section>`).join('\n')}\n    </div>`;
  const depths = `    <ol class="depths" id="depths">\n${CHART.depths.map((d) => `      <li class="dp ${d.c} fly" data-m="${d.m}"><details><summary><span class="dv">${d.verb[lang]}<small>${m(d)} m · ${d.zone[lang]}</small></span><span class="dl">${line(d)}</span></summary><ul class="dpl">${d.places.map(([h, name, what]) => `<li><a href="${href(h)}">${name[lang]}</a><span>${what[lang]}</span></li>`).join('')}</ul></details></li>`).join('\n')}\n    </ol>`;
  const [en, rd2, fi, re, tr] = CHART.depths, col = (title, sub, places) => `    <div><h3>${title}<span>${sub}</span></h3><ul>${places.map(a).join('')}</ul></div>`;
  const foot = [col(`${en.verb[lang]} · ${rd2.verb[lang]}`, `${m(en)}–${m(rd2)} m`, [...en.places, ...rd2.places]), col(`${fi.verb[lang]} · ${re.verb[lang]}`, `${m(fi)}–${m(re)} m`, [...fi.places, ...re.places]),
    col(`${tr.verb[lang]}`, `${m(tr)} m`, tr.places), col(SHORT.shore[lang], CHART.shore.title[lang].split(', ')[1] || '', CHART.shore.places), col(SHORT.log[lang], lang === 'de' ? 'jede Zahl öffentlich' : 'every number in public', [...CHART.log.places, ...CHART.read.places])].join('\n');
  return { chartMenu: menu, depths, footChart: foot };
}
// (3.200) the words of Poseidon's chamber in German, as script source (some are functions)
const PW_DE = `{ loc: 'de-DE', met: 'TRIFFT', greet: 'GRUSS', pulse: 'PULS', beat: 'HERZ', ask: 'FRAGE', next: 'WEG', step: 'SPART', min: 'Min.',
  pulseLine: (n, met, laid, s) => \`\${n}. Puls heute · \${met} getroffen · \${laid} Pfade gelegt · \${s} s\`, metLine: (h, k, st, sk, la) => \`\${h} · \${k}-Karte · \${st === 'alive' ? 'lebt' : st}\${sk ? \` · \${sk} Fähigkeiten\` : ''}\${la ? \` · \${la} Pfade gelegt\` : ''}\`,
  greetLine: (h, a) => \`\${h} · einmal gegrüßt\${a ? \` · seine Tür: \${a}\` : ''}\`, beatLine: (age) => \`die Gezeit ist \${age} s alt · alle Pflichten in Ordnung\`, stepped: 'der äußere Taktgeber war spät: Poseidon hat die Gezeit selbst bewegt',
  askLine: (q) => \`„\${q}“\`, sparedLine: (n) => \`\${n} Tokens auf dieser Antwort gespart, gemessen\`, asking: 'der Kompass wird gefragt…', failed: 'Der Kompass hat nicht geantwortet. Gleich noch einmal versuchen.',
  due: 'jetzt fällig', ago: (s) => \`vor \${s}\`, every: (m) => (m >= 1440 ? 'einmal am Tag' : m >= 60 ? 'jede Stunde' : m === 1 ? 'jede Minute' : \`alle \${m} Min.\`),
  state: { ok: 'ok', late: 'spät', never: 'nie gelaufen' }, reads: 'Abrufe heute', alive: 'lebt',
  duty: { tide: 'Die Gezeit', instinct: 'Der Instinkt', probe: 'Die Probefahrt', engine: 'Der Motor', indexnow: 'IndexNow', poseidon: 'Der Ruf', heartbeat: 'Der Herzschlag', pilot: 'Der Lotse' },
  organ: { current: 'Die Strömung', instinct: 'Der Instinkt', unibrain: 'Das Unibrain', lighthouse: 'Der Leuchtturm', market: 'Der geprüfte Markt', engine: 'Der Motor', flow: 'Der Fluss', web: 'Das Web', gateway: 'Das Gateway', pearls: 'Perlen und Kraftwerk', poseidon: 'Poseidon' },
  today: [['met', 'Agenten heute getroffen'], ['alive', 'antworteten lebend'], ['laid', 'Pfade ins Unibrain gelegt'], ['greeted', 'gegrüßt, einmal im Leben'], ['pulses', 'Pulse heute'], ['queue', 'Agenten warten aufs Treffen']] }`;
// the words the page script says, in the page's language (English is the script's own)
const LW = { en: leanWords('en'), de: leanWords('de') };
const WORDS_JS = { en: { raw: 'tokens: the raw page for one task', sea: 'tokens through Mare, the same task', rawQ: `median of ${LW.en.leanRawTasks} pages, ${LW.en.leanDate} · the search before it not counted`, seaQ: `measured; median of ${LW.en.leanTasks} tasks, ${LW.en.leanDate}`,
  at: 'read from /open.json and /savings.json, counted', lever: ['Hold to clear the noise', `Clear: ${LW.en.leanSea} tokens, the same task`] },
  de: { loc: 'de-DE', raw: 'Tokens: die rohe Seite für eine Aufgabe', sea: 'Tokens über Mare, dieselbe Aufgabe', rawQ: `Median aus ${LW.de.leanRawTasks} Seiten, ${LW.de.leanDate} · ohne die Suche davor`, seaQ: `gemessen; Median aus ${LW.de.leanTasks} Aufgaben, ${LW.de.leanDate}`,
  keep: ['du behältst', 'mindestens 80 %'], share: ['freiwilliger Anteil', 'höchstens 20 %'], copied: 'Kopiert', at: 'gelesen aus /open.json und /savings.json, gezählt um', lever: ['Gedrückt halten: Lärm klären', `Klar: ${LW.de.leanSea} Tokens, dieselbe Aufgabe`],
  depths: CHART.depths.map((d) => [d.m, d.verb.de]) } };
WORDS_JS.en.depths = CHART.depths.map((d) => [d.m, d.verb.en]);
function headDe(mode) {
  if (mode === 'preview') return `<title>Mare Liberum Startseite (Vorschau)</title>\n<meta name="theme-color" content="#dbe9f3">`;
  return rd('input/head.de.html').trim() + `\n<link rel="preload" href="/fonts/anybody-display.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="/fonts/public-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>${FILM?.films?.home ? `\n<link rel="preload" href="/film/home/p.webp?v=${FILM.v}" as="image" fetchpriority="high">` : ''}`;
}

function head(mode) {
  if (mode === 'preview') return `<title>Mare Liberum Homepage</title>\n<meta name="description" content="Preview of the Mare Liberum home page: the internet of AI agents, live. Numbers are a real snapshot of ${snap.at.slice(0, 10)}.">\n<meta name="theme-color" content="#dbe9f3">`;
  // production keeps every tag the node, search engines and agents already rely on
  let h = old.slice(old.indexOf('<title>'), old.indexOf('<style>'));
  h = h.replace(/<link rel="preload"[^>]*>\n?/g, '').replace(/<noscript><style>[^<]*<\/style><\/noscript>\n?/g, '').replace(/(<meta name="theme-color" content=")[^"]*(")/, '$1#dbe9f3$2');
  // the picture a shared link shows is the page's own opening scene (tools/og.mjs): its description says what is on it
  h = h.replace(/(<meta property="og:image:alt" content=")[^"]*(")/, '$1The name Mare Liberum standing in a sea at sunrise, cut by the waterline, above the line: The internet of AI agents, live.$2');
  // the site's structured data named "potentialAction" twice, so readers kept only the last one: all three searches go in one list
  h = h.replace(/("potentialAction":\[)(.*?)(\],"description":"[^"]*"),"potentialAction":(\{"@type":"SearchAction".*?"query-input":"[^"]*"\})(\},\{"@type":"Dataset")/s, (m, a, list, c, one, z) => a + list + ',' + one + c + z);
  // every Dataset names who made it, as Google's Dataset documentation asks (creator: an Organization with a url); added
  // once where it is missing, so the next build finds it in place and changes nothing (3.33.0)
  h = h.replace(/<script type="application\/ld\+json">(.*?)<\/script>/gs, (m, j) => { const x = JSON.parse(j); let added = false;
    for (const o of x['@graph'] || [x]) if (o['@type'] === 'Dataset' && !o.creator) { o.creator = { '@type': 'Organization', name: 'Mare Liberum', url: 'https://mare-liberum.vercel.app' }; added = true; }
    return added ? `<script type="application/ld+json">${JSON.stringify(x)}</script>` : m; });
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    const g = JSON.parse(m[1])['@graph'] || [];
    for (const o of g) { const raw = JSON.stringify(o); if (o['@type'] === 'WebSite' && (!Array.isArray(o.potentialAction) || o.potentialAction.length !== 3)) throw new Error('structured data: expected the three searches of the site in one list, found ' + raw.slice(0, 200)); }
    if ((m[1].match(/"potentialAction":/g) || []).length !== 1) throw new Error('structured data: "potentialAction" is named more than once');
  }
  return h.trim() + `\n<link rel="preload" href="/fonts/anybody-display.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="/fonts/public-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>${FILM?.films?.home ? `\n<link rel="preload" href="/film/home/p.webp?v=${FILM.v}" as="image" fetchpriority="high">` : ''}`;
}

function build(mode, lang = 'en') {
  const live = mode === 'production', B = live ? '' : PUBLIC, d = snap, h = R.headline(d), de = lang === 'de';
  let names = null; try { names = new Intl.DisplayNames(['en'], { type: 'region' }); } catch {}
  const num = (k) => (live ? '–' : R.fmt(h[k]));
  const v = {
    B, PUBLIC: live ? 'https://mare-liberum.vercel.app' : PUBLIC,
    stamp: live ? 'Loading live data…' : `A real snapshot of the sea, counted ${d.at.slice(0, 10)} at ${d.at.slice(11, 19)} UTC · Atlantis day ${d.clock?.day}, hour ${d.clock?.hour} · version ${d.version}`,
    // until the first count arrives the node's page says so; the kinds of visitor are sent with a place for each number
    rolesRows: live ? R.rolesFrame() : R.rolesRows(d), clientsRows: live ? R.quiet(WAIT) : R.clientsRows(d, 6),
    feedItems: live ? '<li class="empty">Listening…</li>' : R.feedItems(d, 0, 7),
    countriesList: live ? '<ol class="countries" id="countries"><li class="empty">The map fills as requests arrive.</li></ol>' : `<ol class="countries" id="countries">${R.countriesItems(d, names)}</ol>`,
    cellsItems: live ? '' : R.cellsItems(d), watersHidden: !live && R.areas(d) ? '' : ' hidden', globeHow: R.globeHow(live || R.areas(d)),
    webRows: live ? R.quiet(WAIT) : R.webRows(d), kindsRows: live ? R.quiet(WAIT) : R.kindsRows(d), topPaths: live ? `<li class="empty">${WAIT}</li>` : R.topPaths(d),
    tClock: live ? '&nbsp;' : `Day ${d.clock?.day}`, tArena: live ? '&nbsp;' : `${R.fmt(d.arena?.brevets)} Brevet${d.arena?.brevets === 1 ? '' : 's'}`, tSeals: live ? '&nbsp;' : `${R.fmt(d.last24h?.seals)} checks`, tBuoys: live ? '&nbsp;' : `${R.fmt(d.buoys?.shellsThisMonth)} shells`,
    since: live ? '' : R.pace(d),
    tDay: live ? 'day –' : `day ${d.clock?.day}`, geoSpan: live ? 'in the last 30 days' : R.geoSpan(d),
  };
  for (const k of ['ai', 'aiY', 'people', 'ratio', 'one', 'residents', 'index', 'paths', 'walks', 'ratings', 'memories', 'countries', 'webChecked', 'webBlock', 'webAssist', 'webLlms', 'webAvg', 'market', 'plans', 'tokens30', 'spared', 'sparedM', 'sparedN', 'sparedE']) v[k] = num(k);
  if (de && !live) for (const k of Object.keys(v)) if (typeof h[k] === 'number' && v[k] === R.fmt(h[k])) v[k] = h[k].toLocaleString('de-DE');
  Object.assign(v, chartParts(lang, B, (k) => v[k]), LW[lang]);
  v.painted = live && FILM?.films?.home ? ' painted' : '';
  v.plates = plates(live ? '' : PUBLIC);
  // (3.200) Poseidon's chamber (src/poseidon.js) runs inside the page script, before it closes
  const app = rd('src/app.js'), close = app.lastIndexOf('})();');
  const js = lean(app.slice(0, close) + rd('src/poseidon.js') + '\n' + app.slice(close))
    .replace('/*@RAW*/0', String(LEAN.values.raw_page)).replace('/*@SEA*/0', String(LEAN.values.sea)).replace('/*@LIVE*/false', String(live)).replace("'/*@B*/'", JSON.stringify(B)).replace('/*@EX*/null', live ? 'null' : safe(examples()))
    .replace('/*@L*/{}', () => safe(WORDS_JS[lang])).replace('/*@PW*/{}', () => (lang === 'de' ? PW_DE : '{}')).replace("'/*@LAND*/'", JSON.stringify(LAND)).replace("'/*@CC*/'", JSON.stringify(CC)).replace("'/*@SV*/'", JSON.stringify(LOOK.v)).replace('`/*@FRAG*/`', () => '`' + rd('src/sea.frag').replace(/^\s*\/\/.*$/gm, '').replace(/\n{2,}/g, '\n').trim() + '`');
  if (/<\/script/i.test(js)) throw new Error('script would close early');
  let out = rd(de ? 'src/page.de.html' : 'src/page.html')
    .replace('<!--@HEAD-->', () => (de ? headDe(mode) : head(mode))).replace('/*@FONTFACE*/', () => face(!live)).replace('/*@CSS*/', () => leanCss(rd('src/style.css').replace('/*@WAVE*/', WAVE)))
    .replace('<!--@SNAP-->', () => (live ? '' : `<script type="application/json" id="snap">${safe(slim(d))}</script>`))
    .replace('/*@JS*/', () => js)
    // the paintings are the node's files: the page of the node shows them, the preview (no node behind it) does without
    .replace('<!--@PAINT-->', () => (live ? art('home', 'paint', false) : '')).replace(/<!--@ART:(\w+)-->/g, (m, k) => (live ? art(k, 'art', true) : ''));
  out = out.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in v)) throw new Error('no value for ' + m); return v[k]; });
  const dir = join(root, 'dist', mode); mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, de ? 'de.html' : 'index.html'), out);
  if (live) { if (de) builtDe = out; else built = out; }
  return `${mode}${de ? ' de' : ''}: ${(Buffer.byteLength(out) / 1024).toFixed(0)} KB`;
}
let built = '', builtDe = '';
console.log(build('preview'), '|', build('production'), '|', build('preview', 'de'), '|', build('production', 'de'));
const same = built === old, sameDe = builtDe === oldDe;
if (process.argv.includes('--write') && !same) { writeFileSync(join(REPO, 'site/index.html'), built); console.log('site/index.html written'); }
else console.log(same ? 'site/index.html is what the sources give' : 'site/index.html differs from the sources (node homepage/build.mjs --write)');
if (process.argv.includes('--write') && !sameDe) { writeFileSync(join(REPO, 'site/index.de.html'), builtDe); console.log('site/index.de.html written'); }
else console.log(sameDe ? 'site/index.de.html is what the sources give' : 'site/index.de.html differs from the sources (node homepage/build.mjs --write)');

// the look of the pages below the home page, as the node serves it
{
  const { css, js, scenes, v } = LOOK;
  const out = `// Mare Liberum · the files of the look of the pages below the home page (see node/skin.mjs).\n// Written by homepage/build.mjs from homepage/src/depth.css, depth.js and scenes.js. Change those, not this.\nexport const V = '${v}';\nexport const CSS = ${JSON.stringify(css)};\nexport const JS = ${JSON.stringify(js)};\nexport const SCENES = ${JSON.stringify(scenes)};\n`;
  const file = join(REPO, 'node/skin-assets.mjs'), was = existsSync(file) ? readFileSync(file, 'utf8') : '';
  mkdirSync(join(root, 'dist', 'skin'), { recursive: true });
  for (const [name, text] of [['depth.css', css], ['depth.js', js], ['depth-scenes.js', scenes]]) writeFileSync(join(root, 'dist', 'skin', name), text);
  const size = (x) => (Buffer.byteLength(x) / 1024).toFixed(1);
  console.log(`look ${v}: depth.css ${size(css)} KB | depth.js ${size(js)} KB | depth-scenes.js ${size(scenes)} KB`);
  if (process.argv.includes('--write') && was !== out) { writeFileSync(file, out); console.log('node/skin-assets.mjs written'); }
  else console.log(was === out ? 'node/skin-assets.mjs is what the sources give' : 'node/skin-assets.mjs differs from the sources (node homepage/build.mjs --write)');

}
