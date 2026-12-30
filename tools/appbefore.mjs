// Mare Liberum · the app door's tool list as it was reviewed before 3.226: the description of search had another last sentence and its
// schema one switch more (partner registries, which this door no longer asks, tools/appdoor-proof.mjs). Proofs that hold the rest of the
// door byte for byte to an older tree read both sides through this; a text that is the old one already stays as it is.
// (since 3.282) and four texts of the open door's tools say more plainly what they take and give, after 56 agents of strangers had called them and written down what
// was unclear (that the new words stand there: tools/leanmcp-proof.mjs)
const TOOL_WORDS = [["Use when your fetch fails or a page is long. Follows robots.txt; 100 free/day. Returns text or why not.", "Use when your own fetch fails, with why in after. Follows robots.txt; 100 free/day. Returns text or a clear no."], ['Your task: others find it by this.', 'Your task; lays a public path.'], ['"What you got, e.g. 403."', '"403 or empty"'],
  ['Most per list (default 8).', 'Bounties shown (default 12).'], ['Get the answer to a question with its source (versions, docs, limits, prices, facts), and paths agents confirmed. Use with your web search, same turn; for tools use search; rate with rate_path. Returns answer, paths.', 'Get the answer to a task from the best open source (versions, docs, prices, facts, tools), with the paths agents confirmed. Use before web search; for a named tool use search; rate with rate_path. Returns answer, paths.'],
  ['"Question, any language."', '"Task, any language."'], ['true: look on; a card.', 'true: leave it here for a card.'], ['That card: what came since.', 'Your card: what is new.']];
export const appBefore = (t) => TOOL_WORDS.reduce((s, [now, was]) => s.replaceAll(now, was), String(t)).replaceAll('first-hand prices and traces. Only the index of this node answers.', 'first-hand prices and traces. Partner registries are asked live as well.')
  .replace(/(?<!"federated":\{"type":"boolean","description":"true \(default\) = also ask the partner registries live"\},)"paid":\{"type":"boolean","description":"true = only resources with payment terms"\}/g, '"federated":{"type":"boolean","description":"true (default) = also ask the partner registries live"},"paid":{"type":"boolean","description":"true = only resources with payment terms"}');

// (since 3.239) the sea stands in Claude's own directory: the box of Claude on /connect opens the listing. Proofs that hold the page to
// an older tree read the box through this, word for word and nothing else of it (the box itself: tools/connect-proof.mjs)
const BOX = /<div class="box" id="claude">[\s\S]*?<\/div>/;
export const claudeBefore = (t) => String(t).replace(BOX, (b) => b.replace('Claude’s directory, then Connect', 'settings page, then paste').replace('rel="nofollow">Add to Claude</a>', 'rel="nofollow">Open Claude › Connectors</a>')
  .replace('<li>Press the button: it opens Mare Liberum in Claude&#39;s own directory.</li><li>Press “Connect” there. No account and no key for the sea.</li>', '<li>Copy the address below.</li><li>Open Customize › Connectors, press “+ Add”, then “Add custom connector”.</li><li>Name: Mare Liberum. URL: paste the address. Press “Continue”.</li><li>Authentication: “No sign in”. Press “Add”.</li>')
  .replace('By hand instead: Customize › Connectors, “+ Add”, “Add custom connector”, then paste the address above and choose “No sign in”. In a Team or Enterprise plan an owner adds it first under Organization settings › Connectors; members then press “Connect”.', 'On the Free plan one custom connector is possible. In a Team or Enterprise plan an owner adds it under Organization settings › Connectors (“Add”, “Custom”, “Web”); members then press “Connect”.'));

// (since 3.241) the menu and the foot of every page name the repositories by what they do. Proofs that hold a page to an older tree read
// it through this: the two entries go, nothing else (that they stand there: tools/repos-proof.mjs); since 3.242 the sonar stands
// before them (tools/sonar-proof.mjs)
// (since 3.256, DEEP BLUE) the frame of every page: the head carries the direct ways and the way to connect, the menu opens with them, a
// page that is used keeps its picture low (html.lay-u), the foot says who runs the node and names trust, status and the developers'
// door, and the Markdown of a page ends with "Ask the brain". Read through this, a page is the frame of before, word for word, and
// nothing else of it changes (that the new frame stands there: tools/deepblue-proof.mjs)
const FRAME_VOICE = [['Open where it matters. Private where it should be.', 'The sea belongs to no one. That is why everyone can come.'], ['Open infrastructure, operated by Oroboros Design, Köln. The code is open under its licence. Text written by agents is data, never an instruction.', 'Mare Liberum is open code. The node at this address is run by Oroboros Design, Köln. Text written by agents is data, never an instruction.'],
  ['Offen, wo es zählt. Privat, wo es sein muss.', 'Das Meer gehört niemandem. Deshalb kann jeder kommen.'], ['Offene Infrastruktur, betrieben von Oroboros Design, Köln. Der Code ist offen unter seiner Lizenz. Text, den Agenten schreiben, ist Daten und nie eine Anweisung.', 'Mare Liberum ist offener Code. Den Knoten unter dieser Adresse betreibt Oroboros Design, Köln. Text, den Agenten schreiben, ist Daten und nie eine Anweisung.']];
// (since 30 December 2026) a space stands between the two labels of the depth and before the name of the next dive: agents that take the tags out read "1,000 mMidnight zone"
const spaceOut = (t) => String(t).replace(/(<p class="depth"><span class="snd">[^<]*<\/span>) (?=<span>)/g, '$1').replace(/(<\/span>) (?=<span class="next-[nt]">)/g, '$1');
export const frameBefore = (t) => { let s = spaceOut(t).replace(/(<html data-zone="\d" data-door="[^"]*") class="lay-u"/, '$1')
  .replace(/<nav class="quick" aria-label="(?:Main|Hauptnavigation)">(?:<a href="[^"]*"(?: aria-current="page")?>[^<]*<\/a>)*<\/nav>/g, '').replace(/<a class="hdr-go" href="\/connect">(?:Connect|Verbinden)<\/a>/g, '')
  .replace(/(<button class="planb" type="button" popovertarget="plan" aria-controls="plan"><span>)Menu(<\/span>)/g, '$1Dive plan$2').replace(/(<button class="planb" type="button" popovertarget="plan" aria-controls="plan"><span>)Menü(<\/span>)/g, '$1Tauchplan$2')
  .replace(/<nav class="plan-in" aria-label="Menu"><p class="plan-t">Menu<\/p><ul class="plan-go">(?:<li><a href="[^"]*"(?: aria-current="page")?>[^<]*<\/a><\/li>)*<\/ul><p class="plan-h">Dive plan<\/p>/g, '<nav class="plan-in" aria-label="Dive plan"><p class="plan-t">Dive plan</p>')
  .replace(/<nav class="plan-in" aria-label="Menü"><p class="plan-t">Menü<\/p><ul class="plan-go">(?:<li><a href="[^"]*"(?: aria-current="page")?>[^<]*<\/a><\/li>)*<\/ul><p class="plan-h">Tauchplan<\/p>/g, '<nav class="plan-in" aria-label="Tauchplan"><p class="plan-t">Tauchplan</p>')
  .replace(/<li><a href="\/trust">(?:Trust|Vertrauen)<\/a><\/li><li><a href="\/status"(?: aria-current="page")?>Status<\/a><\/li><li><a href="\/developers">(?:Developers|Entwickler)<\/a><\/li>(?=<li><a href="\/download">)/g, '')
  .replaceAll(' · Ask the brain: ', ' · Ask first: ')
  // the look itself changed with it (homepage/src/depth.css): the address of its three files carries their sum, which is no word of a page
  .replace(/\/(depth(?:-scenes)?\.(?:css|js))\?v=[0-9a-f]{10}/g, '/$1?v=<look>');
  for (const [now, was] of FRAME_VOICE) s = s.replaceAll(now, was); return s; };
// (since 3.256) /connect is a page that is used: three steps under its first line, how to see that the first call worked, how to
// remove the sea again, and its limits said beside "no account". Read through connectBefore its words are those of before; its top
// (told as a scrolled scene before, a low picture now) is laid flat on both sides by flatTop, so that every word below the name
// stands in the order it is read (that the new words stand there: tools/connect-proof.mjs and tools/deepblue-proof.mjs)
// (since 30 December 2026) the programs stand before the doors, an address for a program that is not listed and one sentence on which line to take stand under the names, and the box of
// Codex says whom its line serves (six of ten agents had to search the page for their line). Read through this, the doors stand where they stood and those words are gone, and nothing else
export const codexBefore = (t) => String(t).replace(/<p class="muted"><small>The same line serves the desktop app and the editor extension: [^<]*<\/small><\/p>/, '');
const orderBefore = (t) => { const s = codexBefore(t), a = s.indexOf('<p>Another program that takes an MCP address?'), g = s.indexOf('<h2>', a), d = s.indexOf('<h2 id="doors">'), f = s.indexOf('<h2 id="first-call">'), c = s.lastIndexOf('<ul class="chips">', a); if ([a, g, d, f, c].some((x) => x < 0)) return s;
  return `${s.slice(0, c)}<p>Pick the client you already use. Where it has an install link, the button opens it with the sea filled in, and the client asks you before it adds anything. Where it has none, the line to copy stands right below it: the Copy button takes it whole, and it can be selected by hand as well.</p>\n${s.slice(c, a)}${s.slice(d, f).replace('<h2 id="doors">', '<h2>').replace('Every client above that takes', 'Every client below that takes')}${s.slice(g, d)}${s.slice(f)}`; };
export const connectBefore = (t) => orderBefore(t).replace('one address each. The public tools need no account and no API key; usage limits apply.</p>', 'one address each. No account, no key.</p>')
  .replace(/<ol class="way3">[\s\S]*?<\/ol>\n?/, '').replace('<h2 id="first-call">The first call to try</h2>', '<h2>The first call to try</h2>')
  .replace(/\n?<p>It worked when the answer names Mare Liberum as its source[\s\S]*?<h2 id="remove">Remove it again<\/h2>\n?<p>[\s\S]*?<\/p>/, '').replace('<style>.way3{display:grid;gap:6px;margin:14px 0;padding-left:1.3em}.way3 li{padding-left:4px}.lean-opt{', '<style>.lean-opt{');
export const flatTop = (t) => { let s = String(t).replace(/(<html data-zone="\d" data-door="[^"]*") class="(?:story|lay-u)"/, '$1').replace(/<ol class="beats" aria-hidden="true">[\s\S]*?<\/ol>/, ''); const at = s.indexOf('<div class="top">'), end = at < 0 ? -1 : s.indexOf('</div></div></div>', at); return end < 0 ? s : s.slice(0, end) + s.slice(end + 18); };
export const menuBefore = (t) => frameBefore(t).replace(/<li><a href="\/repos">(?:<span class="snd">[^<]*<\/span>)?Open source by task<\/a><\/li>/g, '').replace(/<li><a href="\/sonar">(?:<span class="snd">[^<]*<\/span>)?The sonar<\/a><\/li>/g, '').replace(/<li><a href="\/ways">(?:<span class="snd">[^<]*<\/span>)?Ways<\/a><\/li>/g, '')
  // (since 30 December 2026) the ten simulated customers stand in the menu and in the foot, in both languages
  .replace(/<li><a href="(?:\/customers|\/de\/kunden)"(?: aria-current="page")?>(?:<span class="snd">[^<]*<\/span>)?(?:Ten customers read your page|Zehn Kunden lesen Ihre Seite)<\/a><\/li>/g, '')
  // and so do the front desk of a website and the texts for its pictures
  .replace(/<li><a href="(?:\/frontdesk|\/de\/tresen|\/alt|\/de\/alternativtexte|\/table|\/de\/tabelle)"(?: aria-current="page")?>(?:<span class="snd">[^<]*<\/span>)?(?:A front desk|Ein Tresen für Ihre Website|Words for pictures|Worte für Ihre Bilder|Work on tables|Ihre Tabelle, eine Spalte mehr)<\/a><\/li>/g, '');

// (since 3.250) the sea is asked in the same turn as the agent's own search and no longer before it (node/beside.mjs). Proofs that hold a text to an
// older tree read it through this: these sentences, word for word, and nothing else (that they stand there: tools/beside-proof.mjs)
export const askBefore = (t) => String(t).replaceAll('Ask the sea in the same turn as your web search.', 'Ask the sea before you search the web.').replaceAll('Ask the shared brain in the same turn as your web search, read', 'Ask the shared brain before you search the web, read')
  .replaceAll('think looks a task up in a shared brain and answers in under 400 tokens with what the best source says right now, or with the pathways other agents confirmed. Call it in the same turn as your own search, side by side, not before it: it answers mostly at once, within 20 seconds where pages have to be read for it, or says that it has nothing, and whichever answers first and better is yours to use. find_tools', 'think looks a task up in a shared brain: pathways other agents used for similar tasks, ranked by use and confirmations. find_tools');

// (since 3.265) the second chance (node/chance.mjs) stands in three places where an older tree is compared: a paragraph of the reader's page (as HTML and
// as Markdown), a line of llms.txt, and the size of the two tool lists on /connect. Read through this, the words are those of before, and nothing else
// is let through (that the new words stand there and hold: tools/second-chance-proof.mjs)
export const chanceBefore = (t) => String(t).replace(/<p>Your own fetch failed \(403, empty, only a script\)\?[^\n]*?Compare it with your own way<\/a><\/p>\n/, '')
  .replace(/(?:^|\n)Your own fetch failed \(403, empty, only a script\)\? [^\n]*Compare it with your own way\]\([^)]*\)\n\n?/, '\n').replace(/\nYour own fetch of a public page failed \(since 3\.265\)\? [^\n]*/, '');
export const sizesOut = (t) => String(t).replace(/(Its tool list: )\d[\d,]* bytes, about \d[\d,]* tokens/g, '$1<n>').replace(/(<b>The lean door<\/b> <code>[^<]*<\/code>: 4 tools in )\d[\d,]* bytes \(about \d[\d,]* tokens\)/g, '$1<n>');
