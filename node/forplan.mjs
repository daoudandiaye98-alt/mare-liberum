// Mare Liberum · the number for the plan somebody asked about (since 3.283). "What is the maximum memory of a Vercel Function on the Hobby plan?" was answered with "2 GB on Hobby, 4 GB on Pro and Enterprise":
// right, and a program that takes the value has two numbers. Three of the first eight agents of strangers that checked the brain on 30 December 2026 said so. Now the value is the one asked for, and the sentence keeps both.
//   forPlan(value, question)  → { plan, value } or null, where the question names no plan, or the value does not tell them apart
//   headOf(text, row)         → the headings above a row of a table, or null
const PLANS = [['Hobby', /\bhobby\b/i], ['Free', /\bfree\b(?! of)/i], ['Pro', /\bpro\b/i], ['Team', /\bteams?\b(?= plan|s? plan)|\bon team\b/i], ['Business', /\bbusiness\b/i], ['Enterprise', /\benterprise\b/i], ['Paid', /\bpaid\b/i], ['Professional', /\bprofessional\b/i], ['Organization', /\borgani[sz]ation (?:plan|tier)\b/i]];
const WORD = { Hobby: 'hobby', Free: 'free', Pro: 'pro', Team: 'team', Business: 'business', Enterprise: 'enterprise', Paid: 'paid', Professional: 'professional', Organization: 'organi[sz]ation' }, ALL = Object.values(WORD).join('|');
export function forPlan(value, question) {
  const v = String(value ?? ''), q = String(question ?? ''), asked = PLANS.filter(([, re]) => re.test(q)).map(([p]) => p); if (asked.length !== 1 || v.length > 400) return null; const plan = asked[0];
  const on = new RegExp(`\\b(?:on|for|with) (?:the )?(?:${ALL})(?: plans?| ones?| tiers?)?(?:(?:,| and| or) (?:on )?(?:the )?(?:${ALL})(?: plans?| ones?| tiers?)?)*`, 'gi'), mine = new RegExp(`\\b${WORD[plan]}\\b`, 'i');
  // one piece for each plan: cut at a semicolon, and at a comma or "and" in front of a number or of the next "on …"
  const parts = v.split(/;\s*|,\s+(?=\d|on (?:the )?(?:hobby|free|pro|paid|team|business|enterprise))|\s+and\s+(?=\d[\d.,]*\s?[\p{L}%]*\s+(?:on|for|with)\b)/iu).map((x) => x.trim()).filter(Boolean), of = parts.filter((x) => (x.match(on) || []).some((m) => mine.test(m))); if (parts.length < 2 || of.length !== 1 || (of[0].match(on) || []).length !== 1) return null;
  const said = of[0].replace(on, ' ').replace(/^\s*(?:,|and)\s+/i, '').replace(/\s+([,.)])/g, '$1').replace(/\s{2,}/g, ' ').replace(/^[\s,;:]+|[\s,;:.]+$/g, ''); return /\d|\b(?:no|none|unlimited|not)\b/i.test(said) && said.length < 160 ? { plan, value: said } : null;
}

const cells = (l) => l.replace(/^\s*\||\|\s*$/g, '').split('|').map((c) => c.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`_]+/g, '').replace(/\s+/g, ' ').trim()), LINE = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/;
export function headOf(text, row) {
  const r = String(row ?? ''); if ((r.match(/\|/g) || []).length < 1) return null; const want = cells(r).filter(Boolean).join(' '), lines = String(text ?? '').split('\n', 20_000), at = lines.findIndex((l) => l.length < 4000 && l.includes('|') && !LINE.test(l) && cells(l).filter(Boolean).join(' ').includes(want)); if (at < 0 || !want) return null;
  const say = (h) => h.map((c) => c || '–').join(' | ').slice(0, 300), many = cells(lines[at]).length; let first = -1;
  for (let i = at; i >= 0 && i > at - 200; i--) { if (!lines[i].includes('|')) break; if (LINE.test(lines[i]) && lines[i].length < 4000) { const h = i > 0 ? cells(lines[i - 1]) : []; return h.some(Boolean) && i - 1 !== at ? say(h) : null; } first = i; }
  // a page cut for a reader has lost the line under its headings: then the first row of the block is taken, where it is as wide and holds words and no number of its own
  if (first < 0 || first === at) return null; const h = cells(lines[first]); return h.length === many && h.filter((c) => /\p{L}{2,}/u.test(c)).length >= h.length - 1 && !h.some((c) => /^[^\p{L}]*\d/u.test(c)) ? say(h) : null;
}
