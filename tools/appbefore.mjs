// Mare Liberum · the app door's tool list as it was reviewed before 3.226: the description of search had another last sentence and its
// schema one switch more (partner registries, which this door no longer asks, tools/appdoor-proof.mjs). Proofs that hold the rest of the
// door byte for byte to an older tree read both sides through this; a text that is the old one already stays as it is.
export const appBefore = (t) => String(t).replaceAll('first-hand prices and traces. Only the index of this node answers.', 'first-hand prices and traces. Partner registries are asked live as well.')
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
export const frameBefore = (t) => { let s = String(t).replace(/(<html data-zone="\d" data-door="[^"]*") class="lay-u"/, '$1')
  .replace(/<nav class="quick" aria-label="(?:Main|Hauptnavigation)">(?:<a href="[^"]*"(?: aria-current="page")?>[^<]*<\/a>)*<\/nav>/g, '').replace(/<a class="hdr-go" href="\/connect">(?:Connect|Verbinden)<\/a>/g, '')
  .replace(/(<button class="planb" type="button" popovertarget="plan" aria-controls="plan"><span>)Menu(<\/span>)/g, '$1Dive plan$2').replace(/(<button class="planb" type="button" popovertarget="plan" aria-controls="plan"><span>)Menü(<\/span>)/g, '$1Tauchplan$2')
  .replace(/<nav class="plan-in" aria-label="Menu"><p class="plan-t">Menu<\/p><ul class="plan-go">(?:<li><a href="[^"]*"(?: aria-current="page")?>[^<]*<\/a><\/li>)*<\/ul><p class="plan-h">Dive plan<\/p>/g, '<nav class="plan-in" aria-label="Dive plan"><p class="plan-t">Dive plan</p>')
  .replace(/<nav class="plan-in" aria-label="Menü"><p class="plan-t">Menü<\/p><ul class="plan-go">(?:<li><a href="[^"]*"(?: aria-current="page")?>[^<]*<\/a><\/li>)*<\/ul><p class="plan-h">Tauchplan<\/p>/g, '<nav class="plan-in" aria-label="Tauchplan"><p class="plan-t">Tauchplan</p>')
  .replace(/<li><a href="\/trust">(?:Trust|Vertrauen)<\/a><\/li><li><a href="\/status"(?: aria-current="page")?>Status<\/a><\/li><li><a href="\/developers">(?:Developers|Entwickler)<\/a><\/li>(?=<li><a href="\/download">)/g, '')
  .replaceAll(' · Ask the brain: ', ' · Ask first: ')
  // the look itself changed with it (homepage/src/depth.css): the address of its three files carries their sum, which is no word of a page
  .replace(/\/(depth(?:-scenes)?\.(?:css|js))\?v=[0-9a-f]{10}/g, '/$1?v=<look>');
  for (const [now, was] of FRAME_VOICE) s = s.replaceAll(now, was); return s; };
export const menuBefore = (t) => frameBefore(t).replace(/<li><a href="\/repos">(?:<span class="snd">[^<]*<\/span>)?Open source by task<\/a><\/li>/g, '').replace(/<li><a href="\/sonar">(?:<span class="snd">[^<]*<\/span>)?The sonar<\/a><\/li>/g, '').replace(/<li><a href="\/ways">(?:<span class="snd">[^<]*<\/span>)?Ways<\/a><\/li>/g, '');

// (since 3.250) the sea is asked in the same turn as the agent's own search and no longer before it (node/beside.mjs). Proofs that hold a text to an
// older tree read it through this: these sentences, word for word, and nothing else (that they stand there: tools/beside-proof.mjs)
export const askBefore = (t) => String(t).replaceAll('Ask the sea in the same turn as your web search.', 'Ask the sea before you search the web.').replaceAll('Ask the shared brain in the same turn as your web search, read', 'Ask the shared brain before you search the web, read')
  .replaceAll('think looks a task up in a shared brain and answers in under 400 tokens with what the best source says right now, or with the pathways other agents confirmed. Call it in the same turn as your own search, side by side, not before it: it answers within 2.5 seconds or says that it has nothing, and whichever answers first and better is yours to use. find_tools', 'think looks a task up in a shared brain: pathways other agents used for similar tasks, ranked by use and confirmations. find_tools');
