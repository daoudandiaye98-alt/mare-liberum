// Mare Liberum · a question that asks for one thing gets that thing or nothing (since 3.263): what is asked for is read from the question (a year, a date, a person, a place,
// a number, a name), the one sentence that holds it beside the words that tie it is picked out of a page, and a passage that only speaks of the subject is no longer called
// the answer. People, places and prizes in here are made up. No network. Run: node tools/asked-proof.mjs
import assert from 'node:assert/strict';
import { proof, say, noNetwork, finish } from './omega-kit.mjs';
noNetwork();
const { askFor, pick, pickFrom, strict, namesFor, rank, germanOf } = await import('../node/asked.mjs'), { judge, classOf } = await import('../node/sonarjudge.mjs'), { createOpener } = await import('../node/sonaropen.mjs');
const line = (q, text, title) => pick(askFor(q), text, title)?.line ?? null, WIKI = 'https://en.wikipedia.org/wiki/x', LIST = 'https://en.wikipedia.org/w/rest.php/v1/search/page?q=x';
const RAUTEK = `Marlene Rautek (born 4 March 1911, Eberholz) was an Austrian botanist and mountaineer.\n\n## Life\nRautek grew up in Eberholz with two brothers, one of whom, Emil Rautek, became a painter.\n\nIn 1934 she earned her doctorate at the University of Graz under Hermann Dolling. She married the engineer Josef Kalt in 1938.\n\n## Career\nFrom 1946 to 1959 she was the second director of the Alpine Garden in Vorderstein. In 1951 Rautek received the Silver Edelweiss of the Austrian Alpine Society.\n\nShe published 112 papers on mosses.\n\n## Death\nRautek died in Innsbruck on 9 November 1987.\n\n## References\nMarlene Rautek receives the Silver Edelweiss again, Alpine Herald 1999.`;

say('what is asked for');
await proof('a year, a date, a person, a place, a number and a name are told apart, also behind a preposition or a clause', () => {
  for (const [q, w] of [['In which year was Marlene Rautek awarded the Silver Edelweiss?', 'year'], ['On what day, month, and year was Marlene Rautek born?', 'date'], ['What was the month and year when Marlene Rautek opened the Alpine Garden?', 'monthyear'], ['Who was the doctoral advisor of Marlene Rautek?', 'person'], ['Which botanist received the Silver Edelweiss in 1951?', 'person'], ['In which city did Marlene Rautek die?', 'place'], ['What is the name of the village where Marlene Rautek was born?', 'place'], ['How many papers did Marlene Rautek publish?', 'number'], ['As of the 2010 census, what was the population of Eberholz?', 'number'], ['What is the motto of the Austrian Alpine Society?', 'name'], ['When did Marlene Rautek die?', 'when']]) assert.equal(askFor(q)?.want, w, q);
});
await proof('what is no question of this kind is left to the others: how something is done, trouble, tools, a word alone', () => { for (const q of ['how to merge two pdf files', 'npm ERR! code ERESOLVE unable to resolve dependency tree', 'What is the best vector database for Python?', 'photosynthesis', 'What is the difference between Vienna and Graz?', 'rate limit of the GitHub API']) assert.equal(askFor(q), null, q); });

say('the sentence');
await proof('the sentence that holds it is found, across a heading and with a pronoun for the name', () => {
  assert.match(line('In which year did Marlene Rautek receive the Silver Edelweiss of the Austrian Alpine Society?', RAUTEK, 'Marlene Rautek'), /In 1951 Rautek received/); assert.match(line('On what day, month, and year did the Austrian botanist Marlene Rautek die?', RAUTEK, 'Marlene Rautek'), /9 November 1987/);
  assert.match(line('How many papers on mosses did Marlene Rautek publish?', RAUTEK, 'Marlene Rautek'), /112 papers/); assert.match(line('In which city did Marlene Rautek, an Austrian mountaineer who also painted, die?', RAUTEK, 'Marlene Rautek'), /died in Innsbruck/); assert.match(line('Who did Marlene Rautek marry in 1938?', RAUTEK, 'Marlene Rautek'), /Josef Kalt/);
});
await proof('a span of a life is no date of a deed, and what stands under the references is no sentence of the page', () => {
  assert.equal(line('In what year did Oda Brenn become a professor at the University of Vorderstein?', 'Oda Brenn (12 May 1902 – 3 June 1977) became a professor of geology at the University of Vorderstein after the war.', 'Oda Brenn'), null);
  assert.equal(line('In which year did Marlene Rautek receive the Silver Edelweiss of the Alpine Herald again?', '## References\nMarlene Rautek receives the Silver Edelweiss again, Alpine Herald 1999', 'Marlene Rautek'), null);
});
await proof('the name that tells one row from the others has to be there: the page of a prize is no answer for everybody who won it', () => {
  const page = 'The Vorderstein Medal is given every year. The medal was established in 1931 by the city.\n\n## Recipients\n- 1968 – Tobias Imre\n- 1985 – Franz Turnau\n- 1986 – Ida Lossow';
  assert.equal(line('In what year did Konrad Bartel receive the Vorderstein Medal?', page, 'Vorderstein Medal'), null); assert.match(line('In what year did Ida Lossow receive the Vorderstein Medal?', page, 'Vorderstein Medal'), /1986 – Ida Lossow/); assert.match(line('Who received the Vorderstein Medal in 1985?', page, 'Vorderstein Medal'), /Franz Turnau/);
  assert.equal(line('Who received the Vorderstein Medal in 1970?', page, 'Vorderstein Medal'), null);
  assert.equal(line('In what year was Konrad Bartel made an honorary member of the Vorderstein Botanical Society?', 'The society was founded by gardeners.\n\nIn 1962 Ida Lossow was made an honorary member of the society.', 'Vorderstein Botanical Society'), null, 'the year of another member');
  assert.equal(line('Who received the Vorderstein Medal for research on mosses and lichens in 1931?', 'The medal was established in 1931.\n\nTobias Imre received the medal in 1968 for research on mosses and lichens.', 'Vorderstein Medal'), null, 'the winner of another year');
});
await proof('second is not first, a mother is not a daughter, and somebody else\'s death is not his', () => {
  const t = 'Ruben Haas was the first president of the Eberholz Cycling Union.\n\nHis father, Otto Haas, was a baker. After Jakob Haas\'s death on 16 August 1977 the family moved to Graz.';
  assert.equal(line('Who was the second president of the Eberholz Cycling Union?', t, 'Eberholz Cycling Union'), null); assert.match(line('Who was the first president of the Eberholz Cycling Union?', t, 'Eberholz Cycling Union'), /Ruben Haas/);
  assert.equal(line('Who was the daughter of Ruben Haas?', t, 'Ruben Haas'), null); assert.match(line('Who was the father of Ruben Haas?', t, 'Ruben Haas'), /Otto Haas/); assert.equal(line('On what day, month, and year did Ruben Haas die?', t, 'Ruben Haas'), null);
});

await proof('(since 3.263) a page as a reader hands it out: the marks of footnotes end no sentence too late, the box beside an article is read by its labels, two dates in brackets are a life', () => {
  const t = 'Kuno Tarrach\n\nAppointed by\n\n[Selma Voigt](/wiki/Selma_Voigt)\n\nBirth name | Kunibert Tarrach\n\nNamed after | Kuno the Elder\n\nKuno Tarrach (12 March 1908, Graz – 14 January 1997, Vorderstein) was an Austrian judge.[^1] He sat on the high court of Graz.[^2][^3] In 1951 he left the high court for the ministry.[^4] His brother Emil taught music.';
  assert.match(line('Who appointed the judge Kuno Tarrach?', t, 'Kuno Tarrach'), /Appointed by: Selma Voigt/); assert.equal(line('In what year did Kuno Tarrach leave the high court of Graz?', t, 'Kuno Tarrach'), 'Kuno Tarrach: In 1951 he left the high court for the ministry.');
  assert.deepEqual(pick(askFor('On what day, month, and year was Kuno Tarrach born?'), t, 'Kuno Tarrach').said, ['12 march 1908']); assert.deepEqual(pick(askFor('On what day, month, and year did Kuno Tarrach die?'), t, 'Kuno Tarrach').said, ['14 january 1997']);
  assert.equal(line('What breed of horse did Kuno Tarrach keep?', t, 'Kuno Tarrach'), null, 'a label nobody asked for'); assert.equal(line('In what town did Kuno Tarrach have his place of birth?', 'Birth name | Kunibert Tarrach', 'Kuno Tarrach'), null, 'the name of birth is not its place');
});
await proof('(since 3.263) a number belongs to its word and a year to its deed: season 2 is not season 4, the prize of 2008 not the one of 2012, and the election of 1993 no year of a joining', () => {
  assert.equal(line('In Season 2 of Lantern Bay, who finds the hidden map of the lighthouse?', 'Season 4: in hour 2 Karl Petz finds the hidden map of the lighthouse.', 'Lantern Bay'), null); assert.match(line('In Season 4 of Lantern Bay, who finds the hidden map of the lighthouse?', 'Season 4: in hour 2 Karl Petz finds the hidden map of the lighthouse.', 'Lantern Bay'), /Karl Petz/);
  const w = 'Oskar Lind received the Eberholz Prize in 1997, the Traun Medal in 2008, the Vorderstein Prize in 2012 and a ring.'; assert.equal(line('Which scientist received the Vorderstein Prize in 2008?', w, 'Oskar Lind'), null); assert.match(line('Which scientist received the Vorderstein Prize in 2012?', w, 'Oskar Lind'), /Oskar Lind/);
  assert.equal(line('In what year did Oskar Lind join the Traun Workers Union?', 'When the Traun Workers Union won the 1993 Vorderstein election, Oskar Lind joined the council.', 'Oskar Lind'), null);
});
await proof('(since 3.263) what was described may be the page itself', () => { assert.match(line('Which bridge was built in 1957 across the river Traun to connect the old market to the station?', 'The Kadel Bridge is made of concrete.\n\nIt was built in 1957 across the river Traun and connects the old market to the station.', 'Kadel Bridge'), /^Kadel Bridge: It was built in 1957/); });
await proof('(since 3.264) another of the same last name, another award, a note at the foot, and what something was once called', () => {
  // the page of a namesake: his second name is the first name asked for. The page of the one who was asked for, under a short form of his name, is read
  assert.equal(line('What day, month, and year was Daniel Harrow, the figure skater, born?', '# Edwin Harrow\n\nSir Edwin Daniel Harrow (19 December 1902 – 10 October 1983) was an English actor.', 'Edwin Harrow'), null);
  assert.match(line('On what day, month and year was William Harrow born?', '# Bill Harrow\n\nWilliam Harrow (born 19 August 1946) is an American politician.', 'Bill Harrow') || '', /19 August 1946/);
  assert.match(line('What day, month, and year was Daniel Harrow, the figure skater, born?', '# Daniel Harrow (figure skater)\n\nDaniel Harrow (born 18 August 1987) is a British former figure skater.', 'Daniel Harrow (figure skater)') || '', /18 August 1987/);
  // the last word of an award's name is not the award
  assert.equal(line('Who received the Selma Rosenfeld Award in 2010?', '# Marco Ferrante\n\nIn 1996 he won the Italian Prize for Artificial Intelligence and in 2003 the Marie Curie Excellence Award. He is the recipient of an Advanced Grant (2010) given to Luca Bianchi and himself.', 'Marco Ferrante'), null);
  assert.match(line('Who received the Selma Rosenfeld Award in 2010?', '# Selma Rosenfeld Award\n\nThe award is given every year.\n\n- 2009: Anna Koch\n- 2010: Michio Sato\n- 2011: Peter Holm', 'Selma Rosenfeld Award') || '', /Michio Sato/);
  assert.match(line('In what year did Karl Friedrich Kolbe receive the American Chemical Society Award in Pure Chemistry?', '# Karl Friedrich Kolbe\n\nKolbe was awarded the ACS Award in Pure Chemistry in 1934.' + `\n\nHe taught organic matter at a college in the north and wrote about radicals that live long. `.repeat(20), 'Karl Friedrich Kolbe') || '', /1934/, 'its short form');
  assert.equal(line('How many inductees did the Northern Classical Music Hall of Fame have in 2007?', '# Nat Colman\n\n2000: Rock and Roll Hall of Fame inductee\n2007: Hit Parade Hall of Fame inductee 12\n2010: Named among the 50 Great Voices', 'Nat Colman'), null);
  assert.equal(line('Who founded the municipality of Cucarra, Boyana, Colombia?', '# Cucarra\n\nCucarra is a town and municipality in Boyana.\n\n## Referencias\n\n1. ↑ "Municipalities of Colombia", founded by Carlos Mendez. Cucarra, Boyana.', 'Cucarra'), null);
  assert.equal(line('What was the original name of the village of Merrien Springs, Michigan?', '# Merrien Springs, Michigan\n\nVillage of Merrien Springs in Berton County, Michigan, United States. Merrien Springs lies on the Saint Anton River in Michigan.', 'Merrien Springs, Michigan'), null);
  assert.match(line('What was the original name of the village of Merrien Springs, Michigan?', "# Merrien Springs, Michigan\n\nThe village of Merrien Springs was originally called Fox's Prairie, for a chief who lived there.", 'Merrien Springs, Michigan') || '', /Fox's Prairie/);
  const box = '| Born | Amelia Joselyn Billings 12 April 1976 (age 50) New Zealand |'; assert.equal(line('In which town in New Zealand was Amelia Billings born?', box, 'Amelia Billings'), null); assert.match(line('Where was Amelia Billings born?', box, 'Amelia Billings') || '', /New Zealand/);
  assert.match(line('In which town in New Zealand was actress Amelia Billings born and raised?', 'Amelia Billings was born and raised in Masterdon, a town in New Zealand.', 'Amelia Billings') || '', /Masterdon/);
});
await proof('(since 3.264) an office belongs to its field, a day to the word it stands behind, and a first name to its bearer', () => {
  const T = 'Rodrigo Alvear', P = '# Rodrigo Alvear\n\nAlvear appointed Antonio Mucho as his first minister of labor in the government. '; assert.equal(line("Who was Rodrigo Alvear's first Minister of Defence in the government?", P, T), null); assert.match(line("Who was Rodrigo Alvear's first Minister of Labour in the government?", P, T) || '', /Antonio Mucho/, 'spelled either way');
  const J = 'John Bramwell (politician)', Q = 'On what day, month, and year was John Bramwell appointed as a member of the Queensland Legislative Council?'; assert.equal(line(Q, '# John Bramwell\n\nAlthough his membership of the Queensland Legislative Council was a lifetime appointment, Bramwell resigned on 17 November 1869.', J), null); assert.match(line(Q, '# John Bramwell\n\nOn 3 July 1863 he was appointed as a member of the Queensland Legislative Council, and resigned on 17 November 1869.', J) || '', /3 July 1863/); assert.match(line('On what day, month, and year did John Bramwell resign from the Queensland Legislative Council?', '# John Bramwell\n\nBramwell resigned from the Queensland Legislative Council on 17 November 1869.', J) || '', /17 November 1869/);
  assert.equal(line('In what year did Anna Hambleton first appear in Genova City?', '# List of characters\n\nYolanda Hambleton first appeared in Genova City on June 30, 2005, as the mother of Devon.', 'List of characters'), null); assert.match(line('In what year did Anna Hambleton first appear in Genova City?', '# List of characters\n\nAnna Hambleton first appeared in Genova City on June 25, 2008.', 'List of characters') || '', /2008/);
  const D = 'In what year did Belinda Mbeto become the Deputy President of South Africa?'; assert.equal(line(D, "# Belinda Mbeto\n\nIn South Africa's first elections in April 1994, Mbeto became a member of the National Assembly of South Africa.", 'Belinda Mbeto'), null); assert.match(line(D, '# Belinda Mbeto\n\nShe became the Deputy President of South Africa in 2008.', 'Belinda Mbeto') || '', /2008/);
});

say('the judge');
await proof('a passage about the subject is opened, not answered, and it is said what is missing', () => {
  const q = 'In which year was the Nightingale of Eberholz awarded the Silver Edelweiss?', r = judge(classOf(q), q, JSON.stringify({ pages: [{ title: 'Songs of Eberholz', key: 'Songs_of_Eberholz', description: 'Austrian film', excerpt: 'Marlene Rautek, known as the Nightingale of Eberholz, was awarded the Silver Edelweiss and an honorary ring' }] }), { endpoint: LIST });
  assert.equal(r.stage, 'opened'); assert.match(r.lacks.join(), /the year itself/); const w = 'What fellowship was Marlene Rautek awarded in Graz in 1951?', v = judge(classOf(w), w, '# Marlene Rautek\n\nIn 1951 Marlene Rautek was awarded a fellowship in Graz that let her travel for a whole year, and she wrote of it for the rest of her life, mostly to friends.', { endpoint: WIKI }); assert.equal(v.stage, 'opened', JSON.stringify(v)); assert.match(v.lacks.join(), /the name that was asked for/); const p = judge(classOf(q), q, `# Songs of Eberholz\n\nThe film tells of Marlene Rautek, the Nightingale of Eberholz, who was awarded the Silver Edelweiss in 1951.`, { endpoint: WIKI }); assert.equal(p.stage, 'answered'); assert.match(p.line, /in 1951/);
});
await proof('of a list the row that answers names its own page', () => { const q = 'In which year did Ida Lossow found the Institute for Moss Research in Vorderstein?', r = judge(classOf(q), q, JSON.stringify({ pages: [{ title: 'Moss', key: 'Moss', description: 'plants', excerpt: 'Mosses are small plants' }, { title: 'Ida Lossow', key: 'Ida_Lossow', description: 'botanist', excerpt: 'Ida Lossow founded the Institute for Moss Research in Vorderstein in 1962' }] }), { endpoint: LIST }); assert.equal(r.stage, 'answered'); assert.equal(r.source, 'https://en.wikipedia.org/wiki/Ida_Lossow'); });

say('the way there');
const world = (pages, seen) => createOpener({ base: 'https://mare.test', exact: null, search: async () => null, fetch: async (u) => { const x = new URL(u), q = (x.searchParams.get('q') || '').toLowerCase(); seen.push(`${x.hostname.split('.')[0]}:${q}`); const l = Object.keys(pages).filter((t) => q.split(/\s+/).every((w) => `${t} ${pages[t].slice(0, 200)}`.toLowerCase().includes(w))); return new Response(JSON.stringify({ pages: l.map((t) => ({ title: t, key: t.replace(/ /g, '_'), description: '', excerpt: '' })) }), { headers: { 'content-type': 'application/json' } }); }, read: async (u) => { const t = decodeURIComponent(new URL(u).pathname.slice(6)).replace(/_/g, ' '); return pages[t] ? { text: `# ${t}\n\n${pages[t]}`.slice(0, 60_000), whole: `# ${t}\n\n${pages[t]}` } : { error: true, text: 'no page' }; } });
const ticket = (goal) => ({ goal, steps: [{ name: 'Elsewhere', protocol: 'http', endpoint: 'https://nothing.example/api?q=x', score: { serves: 1 } }], fallbacks: [] });
await proof('the encyclopedia is asked for the names alone, in the language of the question, and the page behind them is read', async () => {
  const seen = [], r = await world({ 'Marlene Rautek': RAUTEK }, seen)(ticket('In which year was the Austrian botanist Marlene Rautek given the Silver Edelweiss by the Austrian Alpine Society?')); assert.equal(r.stage, 'answered'); assert.match(r.found, /1951/); assert.ok(seen.some((x) => /^en:(?=.*marlene rautek)/.test(x)), seen.join(' | ')); assert.ok(!seen.some((x) => /^de:/.test(x)), 'an English question with "was" in it does not go to the German one');
  assert.equal(germanOf('When did Marlene Rautek die?'), false); assert.equal(germanOf('What was the height of the Königstein tower?'), false); assert.equal(germanOf('Wann wurde Marlene Rautek geboren?'), true); assert.equal(germanOf('Was ist die Hauptstadt von Peru?'), true);
});
await proof('(since 3.263) a number and a place that belong to a name go with it to the search, and a search that stumbles is asked a second time', async () => {
  assert.deepEqual(namesFor(askFor('What is the fuselage length of the Traun 430 rotorcraft in meters?')), ['Traun 430']); assert.deepEqual(namesFor(askFor('What year was the municipality of Kadel, Vorderstein, Austria, founded?')), ['Kadel, Vorderstein']);
  const was = new Set(), o = createOpener({ base: 'https://mare.test', exact: null, search: async () => null, fetch: async (u) => (!was.has(u) && was.add(u) ? new Response('upstream', { status: 500 }) : new Response(JSON.stringify({ pages: [{ title: 'Marlene Rautek', key: 'Marlene_Rautek', description: '', excerpt: '' }] }), { headers: { 'content-type': 'application/json' } })), read: async () => ({ text: `# Marlene Rautek\n\n${RAUTEK}` }) }), t = await o({ goal: 'In which year did Marlene Rautek receive the Silver Edelweiss?', steps: [{ name: 'Wikipedia', protocol: 'http', endpoint: LIST, score: { serves: 1 } }], fallbacks: [] }); assert.equal(t.stage, 'answered', JSON.stringify(t).slice(0, 400));
});
await proof('a long page is searched whole, behind the sixty thousand characters the reader hands out', async () => { const filler = Array.from({ length: 900 }, (_, i) => `The garden keeps moss number ${i + 1} behind the old wall near the gate of the lower path.`).join('\n\n'); assert.ok(filler.length > 60_000); const r = await world({ 'Marlene Rautek': `Marlene Rautek was a botanist.\n\n${filler}\n\n## Honours\nIn 1951 Rautek received the Silver Edelweiss of the Austrian Alpine Society.` }, [])(ticket('In which year did Marlene Rautek receive the Silver Edelweiss of the Austrian Alpine Society?')); assert.equal(r.stage, 'answered'); assert.match(r.found, /In 1951/); });
await proof('short questions that were answered before still are, and rows are ranked by the names they carry', () => {
  assert.equal(strict(askFor('Who wrote Eberholz Nights?')), false); assert.equal(strict(askFor('In which year was Marlene Rautek given the Silver Edelweiss?')), true); assert.deepEqual(namesFor(askFor('In which year did Marlene Rautek visit Graz?')), ['Marlene Rautek', 'Graz']); assert.equal(rank(askFor('In which year did Marlene Rautek visit Graz?'), ['List of botanists', 'Graz', 'Marlene Rautek'])[0], 2);
  assert.equal(pickFrom(askFor('In which year did Marlene Rautek visit Graz?'), '{"broken"'), null);
});

await finish('asked-proof.mjs', [
  ['a life counts as a date', 'node/asked.mjs', "if (!ask.life) raw = raw.replace(", 'if (false) raw = raw.replace('],
  ['the references are read as text', 'node/asked.mjs', "siehe auch)$/i.test(h)) continue;", "siehe auch)$/i.test(h) && false) continue;"],
  ['anybody on the page will do', 'node/asked.mjs', "    if (first && !(says(first, f)", "    if (false && !(says(first, f)"],
  ['the page of a namesake is read', 'node/asked.mjs', "if (another(ask, T, page)) return null;", ""],
  ['any award is the award', 'node/asked.mjs', "return !own.length || own.filter((r) => r.test(t)).length * 2 >= own.length ||", "return true ||"],
  ['any minister will do', 'node/asked.mjs', "if (ask.field && ![f, H.f, T].some((y) => ask.field.test(y))) continue;", ""],
  ['any office will do', 'node/asked.mjs', "if (ask.role && !ask.role.test(`${T} ${H.f} ${f} ${P}`)) continue;", ""],
  ['the day he left is the day he came', 'node/asked.mjs', "return !e || W.some((w) => w.rx.test(e[1]));", "return true;"],
  ['any bearer of the last name', 'node/asked.mjs', "if (own.some((x) => x.g.length === 2 &&", "if (false && own.some((x) => x.g.length === 2 &&"],
  ['a note at the foot is an answer', 'node/asked.mjs', "if (/^[\\s\\d.*-]*(?:↑|\\^\\s)/.test(raw)) continue;", ""],
  ['what it is counts as what it was called', 'node/asked.mjs', "if (ask.renamed) c = BEFORE.test(f) ? c.filter((x) => calledSo(f, x)) : [];", ""],
  ['somebody is his own birthplace', 'node/asked.mjs', "!(ask.life && ask.groups.some((g) =>", "!(false && ask.groups.some((g) =>"],
  ['a figure may be missing', 'node/asked.mjs', "must: by ? false : fig || (!name", "must: by ? false : (!name"],
  ['a passage is enough', 'node/sonarjudge.mjs', "if (strict(ask) && !C[kind]", "if (false && !C[kind]"],
  ['only all words together are looked up', 'node/sonaropen.mjs', "names = ask ? namesFor(ask) : [];", "names = [];"],
  ['was is German', 'node/asked.mjs', "return g > e || (!e &&", "return /\\bwas\\b|\\bdie\\b/i.test(s) || g > e || (!e &&"],
  ['a footnote joins two sentences', 'node/asked.mjs', "s.replace(/\\[\\^[^\\]\\s]{1,24}\\]|", "s.replace(/NEVER|"],
  ['any label of the box will do', 'node/asked.mjs', "|| (/name/.test(L) && !/name|person/.test(ask.want))) continue; c =", "&& false) continue; c ="],
  ['a life is two dates like others', 'node/asked.mjs', "if (span && G.some(Tn)) for", "if (false) for"],
  ['season 2 is season 4', 'node/asked.mjs', "|| ask.pairs.some((x) => !x.test(f) && !x.test(H.f) && !x.test(T))", ""],
  ['the year of another prize', 'node/asked.mjs', "if (ask.years.length && G.some(", "if (false && G.some("],
  ['the year of an election is one of a deed', 'node/asked.mjs', "return all1.length > 0 && all1.every(", "return false && all1.every("],
  ['the page itself is never the answer', 'node/asked.mjs', "if (mayBeTitle && !ask.renamed && !c.length &&", "if (false && !c.length &&"],
  ['a number is left behind', 'node/asked.mjs', "return [first, more].filter(Boolean).map(whole);", "return [first, more].filter(Boolean);"],
  ['a search that stumbled is given up', 'node/sonaropen.mjs', "if (r.status >= 500 && /", "if (r.status >= 5000 && /"],
  ['the rest of a long page is not looked at', 'node/sonaropen.mjs', "leanPage(g.whole || g.text)", "leanPage(g.text)"],
]);
