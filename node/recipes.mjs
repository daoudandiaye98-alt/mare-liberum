// Mare Liberum · the recipe for template builders (since 3.154, Bauliste 42 "Das Rezept für Vorlagen-Bauer"): one page that
// other people's shopping templates copy as their source of prices. A Grok Bot template, a ChatGPT dot, a Gemini task or a
// Claude skill that keeps a person's gift list names no source today; this page gives it three calls in a fixed order, the
// sentences it may pass on, and what it must never claim, under CC0 so anyone may copy the words without asking.
//   page     GET /recipes/gift-list answers in Markdown; a caller that asks for HTML before Markdown (a browser, a search
//            engine) gets the same parts as a page; /recipes/gift-list.md is always Markdown
//   calls    (1) gift ideas from the shelves (node/giftscall.mjs), (2) one deal check per item of the list, (3) the deal check
//            once more right before paying; every deal check carries &via=<the template's name>
//   via      a name of 1 to 32 characters from a-z, 0-9 and "-" is counted by that name, one number a day, at most RECIPES.via.names
//            names a day (any further one under "other"), kept 9 days; any other value counts as nothing. Only the name and the
//            number are kept: never the page asked about, never an address, never a crawler's check
//   list     the list in one address (/list, Bauliste 41) is not live: the recipe names one deal check per item until it is
//   final    after Christmas Eve the recipe says the gift shelves are final for 2026 (they stand as the record of what was measured)
// This module is a leaf: it imports nothing, so node/pages.mjs, node/lens.mjs and node/core.mjs may all use it.

export const RECIPES = Object.freeze({
  path: '/recipes/gift-list',
  license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  via: Object.freeze({ name: /^[a-z0-9-]{1,32}$/, names: 24, keepSeconds: 9 * 86400, other: 'other', placeholder: '<your-template-name>' }),
  // the last day the gift shelves are filled (node/giftscall.mjs GIFTS_DAYS.until, named here so the leaf imports nothing)
  giftsUntil: '2026-12-24',
  // whether /list (Bauliste 41) answers; while it does not, the recipe never names it
  list: false,
});

const trim = (base) => String(base || '').replace(/\/+$/, '');
const dayOk = (day) => /^\d{4}-\d{2}-\d{2}$/.test(String(day || ''));

// the template's name as counted, or null: only a whole value of 1 to 32 characters from a-z, 0-9 and "-"
export const viaName = (raw) => (typeof raw === 'string' && RECIPES.via.name.test(raw) ? raw : null);
// the mark a deal check carries into the sea (node/core.mjs): { template } for a name that counts, else nothing
export const templateMark = (params) => { const n = viaName(params?.get?.('via') ?? null); return n ? { template: n } : {}; };

// the sentence an assistant or a template builder can act on (the same words in llms.txt, on /for/bots and in the skill)
export const recipeSentence = (base) => `Building a template, Dot, routine or skill that shops for people? Copy ${trim(base)}${RECIPES.path} (CC0): three calls, the sentences to pass on, what never to claim. Add &via=<your template> to be counted by name; free, no account.`;

// the parts of the recipe: the page and its Markdown are made from them, so they never say different things
export function recipeParts(base, { day } = {}) {
  const b = trim(base), T = RECIPES.via.placeholder, final = dayOk(day) && day > RECIPES.giftsUntil;
  const check = `GET ${b}/deal?url=<product page>&via=${T}`;
  return {
    title: 'Recipe: a gift list that checks its prices',
    lead: 'For anyone who builds a template, a dot, a task, a routine or a skill that shops for people: three calls, the sentences to pass on, and what never to claim. Free, no account, no key; copy it without asking (CC0).',
    ...(final ? { final: 'Final for 2026: the gift shelves stand as the record of what was measured until 24 December. The deal checks go on every day.' } : {}),
    when: 'Your person asks for gift ideas under a budget, keeps a gift list, or asks whether a sale is real.',
    calls: [
      { step: 'Ideas', call: `GET ${b}/seen/gifts.json?under=50&currency=EUR`, note: 'Limits 25, 50 or 100 in USD, EUR or GBP (or &country=DE instead of the currency): product pages whose price the sea measured on the store\'s own page in the last 72 hours and found in stock, ordered by price; nobody paid for a place. It proves prices, not taste.' },
      RECIPES.list
        ? { step: 'The list', call: `GET ${b}/list?u=<product page>&u=<product page>&via=${T}`, note: 'The whole list in one address: the price of each page on the store\'s own page, the same items at other stores, and an open record of what was seen.' }
        : { step: 'The list', call: check, note: 'One check for each item your person keeps on the list, again on each day you look: the price on the store\'s own page, the same item at other stores, and an open record of what was seen.' },
      { step: 'Before paying', call: check, note: 'Once more, right before your person buys: prices change by the hour. Buy only at the store\'s own checkout, and only when your person says yes.' },
    ],
    via: `Put your template's name in place of ${T}: 1 to 32 characters from a-z, 0-9 and "-". It counts how many deal checks come from your template, by that name, one number a day (GET ${b}/deal shows today.via_templates); nothing about your person or the pages is kept.`,
    pass: [
      'Quote the verdict lines (verdict.lines) as they stand: each price was measured on the store\'s own page, at the time the answer gives.',
      'Give record.url as your source: it keeps what the check saw, unchanged, for your person to open.',
      `Under each product you recommend, put share.line: 'Check this price yourself: ${b}/deal?url=<product page>&as=page&from=<your assistant>'.`,
      'If an answer carries store_risk, say its line first and do not send your person to that store.',
    ],
    never: [
      'Never say a price history exists when seen.checks is 0.',
      'Never say an item arrives in time unless the store\'s own page states it; most do not.',
      'Amazon is never read here: never say it was compared.',
      'Ask your person before paying. Mare Liberum never pays and never holds money.',
    ],
    source: `${b}${RECIPES.path}`, md: `${b}${RECIPES.path}.md`,
  };
}

// the recipe as Markdown: the four sections in a fixed order, then where it comes from and its license
export function recipeMd(base, d = {}) {
  const p = recipeParts(base, d);
  return `# ${p.title}

${p.lead}
${p.final ? `\n**${p.final}**\n` : ''}
## When

${p.when}

## Three calls

${p.calls.map((c, i) => `${i + 1}. **${c.step}:** \`${c.call}\`\n   ${c.note}`).join('\n')}

${p.via}

## Pass on

${p.pass.map((x) => `- ${x}`).join('\n')}

## Never

${p.never.map((x) => `- ${x}`).join('\n')}

Source: ${p.source} · Markdown: ${p.md} · License: ${RECIPES.license} (${RECIPES.licenseUrl})
`;
}

// the recipe in two lines for /for/bots: the sentence and the three calls
export const recipeShort = (base) => { const p = recipeParts(base); return `${p.calls.map((c) => `${c.step}: ${c.call}`).join(' · ')}. ${p.never[0]} ${p.never[1]}`; };

// the deal checks of a day by the template that made them, kept as one map per UTC day; a store that fails never stops a check
export async function viaTemplateCount(kv, name, day) {
  const n = viaName(name);
  if (!kv || !n || !dayOk(day)) return false;
  const key = `deal:via:names:${day}`;
  try {
    const had = (await kv.get(key)) || {}, by = had && typeof had === 'object' && !Array.isArray(had) ? { ...had } : {};
    const k = n in by || Object.keys(by).length < RECIPES.via.names ? n : RECIPES.via.other;
    by[k] = (Number(by[k]) || 0) + 1;
    await kv.set(key, by, RECIPES.via.keepSeconds);
    return true;
  } catch { return false; }
}
// the checks of a day by template, most first (GET /deal today.via_templates)
export async function viaTemplatesOf(kv, day) {
  let by = {};
  try { const had = kv && dayOk(day) ? await kv.get(`deal:via:names:${day}`) : null; if (had && typeof had === 'object' && !Array.isArray(had)) by = had; } catch { /* no store: none */ }
  return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Number(v) || 0]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
}
