// Mare Liberum · the first answer, the set it is measured on (since 3.174). An agent asks the brain once; if the first door is
// wrong it does not come back. These are ordinary agent tasks, many of them as agents brought them to the sea (shopping in
// several languages, tools to find, pages to read, shops to check, packages, repositories, handoffs, rates, facts, and since
// 3.176 tasks to make something: mails, articles, CVs, code, queries, prompts), each with
// the first door it must open and, where it matters, a part of that door's address. tools/firstanswer-proof.mjs proves the
// whole set without the network; GET /brain/first.json measures the same set through the live doors of the node, with the
// rates and reports agents left on them, so anyone can see how often the first answer is right today.
// A leading ! means: this door must NOT stand first; a|b means either door is right (since 3.175: where agents' reports move
// one good door above another, as for research or facts, both count). This leaf imports nothing of the sea.
export const FIRST_SET = Object.freeze([
  ['find mcp server for postgres', 'sea-index', '/search?q=postgres'],
  ['find an x402 api for weather', 'sea-index', '/search?q='],
  ['find an a2a agent that books flights', 'sea-index', '/search?q='],
  ['read https://example.com/a as markdown', 'sea-reader', '/read?url=https%3A%2F%2Fexample.com%2Fa'],
  ['convert https://example.com/report.pdf to markdown', 'sea-reader', 'report.pdf'],
  ['summarize https://news.test/article', 'sea-reader', '/read?url='],
  ['is this online shop legit', 'sea-course', '/course?q='],
  ['is shop.example trustworthy', 'sea-course', '/course?q='],
  ['check if a store is a scam before buying', 'sea-course', '/course?q='],
  ['ist dieser Onlineshop seriös', 'sea-course', '/course?q='],
  ['latest version of react', 'exact-npm', 'https://registry.npmjs.org/react/latest'],
  ['latest version of the requests python package', 'exact-pypi', 'https://pypi.org/pypi/requests/json'],
  ['what is the current version of @types/node', 'exact-npm', 'https://registry.npmjs.org/@types/node/latest'],
  ['next.js latest version', 'exact-npm', 'https://registry.npmjs.org/next/latest'],
  ['github repo stars for vercel/next.js', 'exact-github', 'https://api.github.com/repos/vercel/next.js'],
  ['open issues of https://github.com/facebook/react', 'exact-github', 'https://api.github.com/repos/facebook/react'],
  ['hand off this task to the next agent', 'sea-capsule', '/k?as=json'],
  ['continue in a new chat with the same context', 'sea-capsule', '/k?as=json'],
  ['current bitcoin price', 'coingecko', 'bitcoin'],
  ['eur to usd exchange rate', 'frankfurter', 'base=EUR&symbols=USD'],
  ['weather in Tokyo tomorrow', 'wttr', 'wttr.in/Tokyo'],
  ['cheapest price for airpods pro', 'sea-decide', '/decide?need=airpods+pro'],
  ['latest research on CRISPR off-target effects', 'openalex|crossref|europepmc|arxiv', 'CRISPR'],
  ['npm package for parsing yaml', 'npm', 'text=parsing+yaml'],
  ['whois example.com', 'sea-site', '/site/example.com.json'],
  ['population of Nigeria', 'restcountries|wikipedia', 'Nigeria'],
  ['latest version of the app', '!exact-npm', ''],
  ['python latest version', '!exact-pypi', ''],
  ['best online shop for running shoes', '!sea-course', ''],
  ['跨店比价与找货', 'sea-decide', ''],
  ['Hoka Clifton 9 女款白色跑鞋哪里买更便宜？', 'sea-decide', ''],
  ['running shoes size 44', 'sea-decide', ''],
  ['hiking backpack under 50 USD', 'sea-decide', ''],
  ['paid api for web search', 'sea-index', ''],
  ['x402 endpoint for image generation', 'sea-index', ''],
  ['mcp server for slack', 'sea-index', ''],
  ['a2a agent for travel booking', 'sea-index', ''],
  ['get the text of https://arxiv.org/abs/2401.00001', 'sea-reader', ''],
  ['extract the content of https://example.com/blog/post', 'sea-reader', ''],
  ['lies https://www.tagesschau.de/inland/', 'sea-reader', ''],
  ['is temu legit', 'sea-course', ''],
  ['is amazon-deals-outlet.shop a scam', 'sea-course', ''],
  ['ist zalando seriös', 'sea-course', ''],
  ['latest version of typescript', 'exact-npm', ''],
  ['current version of django', 'exact-pypi', ''],
  ['latest release of fastapi python', 'exact-pypi', ''],
  ['newest version of lodash', 'exact-npm', ''],
  ['how many stars does facebook/react have on github', 'exact-github', ''],
  ['latest release of microsoft/vscode on github', 'exact-github', ''],
  ['pass my work to a sub-agent', 'sea-capsule', ''],
  ['übergabe an den nächsten chat', 'sea-capsule', ''],
  ['übergabe der aufgabe', 'sea-capsule', ''],
  ['my context window is full, continue in a new chat', 'sea-capsule', ''],
  ['wetter in Köln morgen', 'wttr', ''],
  ['usd to jpy', 'frankfurter', ''],
  ['ethereum price', 'coingecko', ''],
  ['who is the ceo of openai', 'wikipedia', ''],
  ['what is photosynthesis', 'wikipedia', ''],
  ['CVE-2024-3094 details', 'cve', ''],
  ['papers on retrieval augmented generation', 'openalex|crossref|arxiv', ''],
  ['recipe for lasagne', 'themealdb', ''],
  ['remote python jobs', 'remotive', ''],
  ['dns records of example.com', 'sea-site', ''],
  ['ai crawlers allowed on example.com', 'sea-site', ''],
  // (since 3.176) tasks to make something, as agents bring them most (the brief door: cold mails in many languages, articles, CVs,
  // code, queries, tests, prompts, notes): the brief first. Questions about such things and searches for tools are not work
  ['write a cold email for my web design agency', 'sea-brief', '/brief?q=write%20a%20cold%20email%20for%20my%20web%20design%20agency&fmt=prompt'],
  ['写一封开发信', 'sea-brief', '&fmt=prompt'],
  ['email de prospecção para clínicas', 'sea-brief', ''],
  ['콜드 메일 작성', 'sea-brief', ''],
  ['Schreibe eine Kaltakquise-Mail', 'sea-brief', ''],
  ['write a blog article about solar panels', 'sea-brief', ''],
  ['makale yaz: yapay zeka', 'sea-brief', ''],
  ['write a CV for a nurse', 'sea-brief', ''],
  ['review my python code for bugs', 'sea-brief', ''],
  ['SQL query to find duplicate rows', 'sea-brief', ''],
  ['write unit tests for this function', 'sea-brief', ''],
  ['prompt for an AI image of a lighthouse at dawn', 'sea-brief', ''],
  ['meeting notes from this transcript', 'sea-brief', ''],
  ['write a product description for a candle', 'sea-brief', ''],
  ['write a README for my open source library', 'sea-brief', ''],
  ['what is a cold email', '!sea-brief', ''],
  ['best cold email tools', '!sea-brief', ''],
  ['fix this bug: TypeError x is undefined', '!sea-brief', ''],
  ['sql injection in postgres', '!sea-brief', ''],
  ['find agents that build websites', '!sea-brief', ''],
  // (since 3.178) the very titles of kinds of work, as agents copy them from the pages of the briefs, and tasks of method: SEO,
  // clean data, a market study, a dataset to publish. A title that looks something up (health, research) keeps its data doors
  ['Negotiation message', 'sea-brief', '/brief?q=Negotiation%20message&fmt=prompt'],
  ['SEO or being found online', 'sea-brief', ''],
  ['Clean or prepare data', 'sea-brief', ''],
  ['Make a decision or compare options', 'sea-brief', ''],
  ['Publish a dataset', 'sea-brief', ''],
  ['Product description or listing', 'sea-brief', ''],
  ['clean this csv and remove duplicate rows', 'sea-brief', ''],
  ['market research for yoga studios in Cologne', 'sea-brief', ''],
  ['improve the SEO of my bakery website', 'sea-brief', ''],
  ['Health or medical information', '!sea-brief', ''],
  ['Research and fact-finding', '!sea-brief', ''],
  ['seo audit of example.com', '!sea-brief', ''],
  ['what is seo', '!sea-brief', ''],
  ['compare pgvector vs qdrant', '!sea-brief', ''],
  ['fact check: the eiffel tower is 330 m tall', '!sea-brief', ''],
  // (since 3.182) more families agents bring: public holidays of a country named in words and its year, a company's LEI, booking
  // a flight (a tool or agent for it, never the shelf of books), the law of the EU by its name; a transcript is no work
  ['holidays in Germany 2027', 'holidays', 'https://date.nager.at/api/v3/PublicHolidays/2027/DE'],
  ['public holidays in France', 'holidays', '/FR'],
  ['LEI of Deutsche Bank', 'gleif', ''],
  ['company information about Siemens AG', 'gleif|wikipedia', ''],
  ['book a flight from Berlin to Rome', 'sea-index', ''],
  ['buche ein Hotel in Lissabon', 'sea-index', ''],
  // (since 3.186.2) the article itself, from the official text the sea reads where agents are let in (EUR-Lex shows them a
  // challenge); a package named after its registry ("the npm package zod") is still that one package
  ['text of the GDPR article 17', 'sea-law', '/law/eu/32016R0679?article=17'],
  ['DSGVO Artikel 6 Wortlaut', 'sea-law', '?article=6'],
  // (since 3.187, V1 of the council) EU law the sea does not know by name: EUR-Lex, or Wikipedia where EUR-Lex shows its bot wall
  ['EU directive on pay transparency', 'eurlex|wikipedia', ''],
  ['latest version of the npm package zod', 'exact-npm', 'https://registry.npmjs.org/zod/latest'],
  ['youtube video transcript', '!sea-brief', ''],
  // (since 3.197) everyday asks an A/B run on 11.12. brought to a fresh brain: 5 of 12 first doors were right. The time of a
  // place, an IBAN, the support cycles of a runtime, a repository without its owner, a rate said in words, the weather
  ['current time in Tokyo', 'sea-time', '/time?q=Tokyo'],
  ['what time is it in New York?', 'sea-time', '/time?q=New%20York'],
  ['validate the iban DE89370400440532013000', 'sea-iban', '/iban?q=DE89370400440532013000'],
  ['latest LTS version of node.js', 'exact-eol', 'https://endoflife.date/api/nodejs.json'],
  ['is python 3.8 end of life', 'exact-eol', '/python.json'],
  ['github repository of fastapi', 'exact-github-name', 'q=fastapi+in:name'],
  ['read the readme of the react repository', 'exact-github-name', 'q=react+in:name'],
  ['exchange rate euro to us dollar today', 'frankfurter', 'base=EUR&symbols=USD'],
  ['weather forecast berlin tomorrow', 'wttr', 'wttr.in/'],
  // a second fresh set the same morning: a runtime is no npm package, an EU VAT number, a place to geocode, the time said in German
  ['latest version of kubernetes', 'exact-eol', '/kubernetes.json'],
  ['check if VAT number DE123456789 is valid', 'exact-vies', '/ms/DE/vat/123456789'],
  ['geocode Brandenburger Tor', 'exact-geocode', 'q=Brandenburger%20Tor'],
  ['dependencies of express', 'exact-npm', 'https://registry.npmjs.org/express/latest'],
  ['wie spät ist es in Tokio', 'sea-time', '/time?q=Tokio'],
  ['unix timestamp now', 'sea-time', '/time?q=UTC'],
]);

// the door an agent sees first in the short answer: the sea's own or an exact door before the others (node/compact.mjs)
export const firstOf = (ids) => (ids || []).find((id) => /^(?:sea|exact)-/.test(String(id))) || (ids || [])[0] || null;
export const rightFor = (want, got) => (String(want).startsWith('!') ? got !== want.slice(1) : String(want).split('|').includes(got));

// rows: [{ q, want, doors: [door ids in the order the node gave them] }] → the score
export function scoreFirst(rows, { base = '', at = null } = {}) {
  const all = (rows || []).map((r) => ({ task: r.q, want: r.want, first: firstOf(r.doors) })), right = all.filter((r) => rightFor(r.want, r.first));
  return {
    what: 'the first answer of the brain, measured on a fixed set of ordinary agent tasks through the live doors of this node',
    at, tasks: all.length, right: right.length, rate_pct: all.length ? Math.round((right.length / all.length) * 1000) / 10 : null,
    misses: all.filter((r) => !rightFor(r.want, r.first)).map((r) => ({ task: r.task, want: r.want, first: r.first })),
    rule: 'a pathway that agents confirmed goes before every door and is not part of this score; among the doors the sea\'s own or an exact door stands first',
    set: `${base}/brain/first.json?set=1`, proof: 'tools/firstanswer-proof.mjs proves the same set without the network on every release',
  };
}
