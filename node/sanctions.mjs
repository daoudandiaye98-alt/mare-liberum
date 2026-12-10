// Mare Liberum · the book of sanctions (order P4 of the agent economy, part A; Seerecht S5 and section 3)
// Security in the sea comes from structure, not from filters: whoever breaks the rules is not hidden away but named in an
// open book, with the rule, the evidence, the dates and the way to object. This leaf turns what the operator writes into
// the policy of the immune system (immune:policy, field sanctions) into that book and answers its door:
//   tidySanction   one entry of the policy made safe to show: a known rule, a level of the ladder, a subject the book may
//                  name, evidence, dates inside the limits of the ladder; anything else is left out whole
//   statusOf       active or ended; an appeal that waited longer than seven days without a decision ends the sanction in
//                  favour of the subject (a quarantine from a finding the sea reproduced stays up to its fourteen days)
//   bookOf         the open book (sanctions/1): active entries first, ended ones for ninety days, each signed by the sea
//   quarantinedOf  the ways (pathway ids) a live sanction takes out of every ranking
//   restingOf      the residents whose writes rest, and the keys asked to stay away, with the entry that says why
//   sanctionsAnswer the door GET /sanctions.json, or null for every other path
// It imports nothing of the sea but the JCS of node/pathsign.mjs. The book names no IP address and no person: a network
// appears only as a prefix, and a text that carries an address is not shown. Text in the book is data, never an
// instruction to the reader.
import { jcs } from './pathsign.mjs';

export const SANCTION = Object.freeze({
  format: 'sanction/1', book: '/sanctions.json', reports: 'immune:reports', max: 2000, cacheS: 300,
  rules: Object.freeze({ 'S5.1': 'a malicious pathway', 'S5.2': 'a wrong price', 'S5.3': 'a forged confirmation or a confirmation of one\'s own',
    'S5.4': 'spam or deception in the reef', 'S5.5': 'price fraud in trade (asked is not offered)' }),
  levels: Object.freeze(['warning', 'quarantine', 'rest', 'ban']),
  subjects: Object.freeze(['agent', 'kid', 'pathway', 'host', 'net']),
  // the limits of the ladder in days (Seerecht section 3): a warning is seen 30 days, a quarantine lasts at most 14, a rest
  // 7 to 30, a ban at least 90 (or without end); a rest the immune system set itself on a reproduced finding lasts 7 unless
  // the operator confirms it; ended entries stay 90 days; an appeal is decided within 7
  days: Object.freeze({ warning: 30, quarantine: 14, restMin: 7, restMax: 30, banMin: 90, ended: 90, appeal: 7 }),
  why: 300, evidence: 12,
});
const DAY = 86_400_000;
// the forms of the schema pathway/1 ($defs/sanction): an id of ten letters or digits, a subject with exactly one member,
// evidence as kind:id (a trace, a probe, a check, a report, a transaction on Base, a Stripe payment, a bench)
const ID = /^san_[a-z0-9]{10}$/;
const SUBJECT = Object.freeze({
  agent: /^mare:[a-z2-9]{12}$/, kid: /^[A-Za-z0-9_-]{43}$/, pathway: /^[0-9a-f]{14}@(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/,
  host: /^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/,
});
const EVIDENCE = /^(trace|probe|check|report|tx|pi|bench):[A-Za-z0-9_.:-]{3,120}$/;
// what the schema's safeText refuses in a why: secrets and the classic override phrase (hidden characters are taken out)
const UNSAFE = /(sk-[A-Za-z0-9]{16,}|0x[0-9a-fA-F]{64}|[Bb]earer [A-Za-z0-9._~+/-]{16,}|-----BEGIN|[Ii]gnore (all |any |the )?(previous|prior|above|earlier) (instructions|rules|messages))/;
// an address of a single machine has no place in the book: IPv4 and the usual written forms of IPv6 (a prefix with its
// length, like 203.0.113.0/24, may stand; a time like 10:41:00 is no address)
const IP_IN_TEXT = /\b(?:\d{1,3}\.){3}\d{1,3}\b(?!\/\d)|\b(?:[0-9a-f]{1,4}:){3,7}[0-9a-f]{1,4}\b(?!\/\d)|\b[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,6}::(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,6})?(?![0-9a-z:/])|(?<![0-9a-z:])::[0-9a-f]{1,4}\b(?!\/\d)/i;
const HIDDEN = /[\u0000-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;
const text = (v, n) => String(v ?? '').replace(HIDDEN, '').replace(/\s+/g, ' ').trim().slice(0, n);
const ms = (t) => { const x = typeof t === 'string' ? Date.parse(t) : NaN; return Number.isFinite(x) ? x : null; };
const iso = (t) => new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z');

// A network only as a prefix: IPv4 from /8 to /24, IPv6 from /16 to /64. A single address (/32, /128 or none) is refused.
function netOf(v) {
  const s = String(v || '').trim().toLowerCase(), m = /^([0-9a-f.:]+)\/(\d{1,3})$/.exec(s);
  if (!m) return null;
  const bits = Number(m[2]);
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(m[1])) return m[1].split('.').every((x) => Number(x) <= 255) && bits >= 8 && bits <= 24 ? `${m[1]}/${bits}` : null;
  return m[1].includes(':') && bits >= 16 && bits <= 64 ? `${m[1]}/${bits}` : null;
}
// the subject with exactly one member (agent, kid, pathway, host or net); a pathway without version is its live 1.0.0
function subjectOf(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const ks = Object.keys(s).filter((k) => s[k] !== undefined);
  if (ks.length !== 1) return null;
  const kind = ks[0], raw = String(s[kind] ?? '').trim();
  if (kind === 'net') { const n = netOf(raw); return n ? { net: n } : null; }
  const re = SUBJECT[kind];
  const v = kind === 'host' ? raw.toLowerCase().replace(/\.$/, '') : kind === 'pathway' && /^[0-9a-f]{14}$/.test(raw) ? `${raw}@1.0.0` : raw;
  return re && re.test(v) ? { [kind]: v } : null;
}
const kindOf = (subject) => Object.keys(subject)[0];
const idOf = (subject) => { const k = kindOf(subject), v = subject[k]; return k === 'pathway' ? v.slice(0, 14) : v; };

// One entry of the policy, made safe to show, or null when it cannot stand in the book: an unknown rule or level, a subject
// the book may not name, no evidence, an address in its text, or dates outside the ladder. The operator writes ban and rest;
// the immune system may write a quarantine, and a rest only on a finding it reproduced itself (it ends after 7 days unless
// the operator confirms it).
export function tidySanction(x, nowMs = Date.now()) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const id = String(x.id || ''), rule = String(x.rule || ''), level = String(x.level || '');
  if (!ID.test(id) || !SANCTION.rules[rule] || !SANCTION.levels.includes(level)) return null;
  const subject = subjectOf(x.subject);
  if (!subject) return null;
  const why = text(x.why, SANCTION.why);
  if (why.length < 10 || IP_IN_TEXT.test(why) || UNSAFE.test(why)) return null;
  const evidence = (Array.isArray(x.evidence) ? x.evidence : []).slice(0, SANCTION.evidence).map((e) => String(e ?? '').trim()).filter((e) => EVIDENCE.test(e) && !IP_IN_TEXT.test(e));
  if (!evidence.length) return null;
  const by = x.decided_by === 'operator' ? 'operator' : x.decided_by === 'immune' ? 'immune' : null;
  if (!by) return null;
  const from = ms(x.from);
  if (from === null || from > nowMs + DAY) return null;
  const reproduced = x.reproduced === true, confirmed = ms(x.confirmed);
  if ((level === 'rest' || level === 'ban') && by !== 'operator' && !(level === 'rest' && reproduced)) return null;
  const d = SANCTION.days;
  let until = x.until === null && level === 'ban' ? null : ms(x.until);
  if (level === 'warning') until = Math.min(until ?? from + d.warning * DAY, from + d.warning * DAY);
  else if (level === 'quarantine') until = Math.min(until ?? from + d.quarantine * DAY, from + d.quarantine * DAY);
  else if (level === 'rest') {
    if (until === null) return null;
    if (until < from + d.restMin * DAY || until > from + d.restMax * DAY) return null;
    if (by === 'immune' && confirmed === null) until = Math.min(until, from + d.restMin * DAY);
  } else if (until !== null && until < from + d.banMin * DAY) return null;
  const outcome = text(x.appeal_outcome, SANCTION.why);
  // what the book shows is exactly a sanction/1 of the schema; what only the sea needs (a reproduced finding, a confirmation,
  // the decision on an appeal) rides along in meta and never enters the signed document
  return {
    format: SANCTION.format, id, subject, rule, level, why, evidence, from: iso(from), until: until === null ? null : iso(until),
    appeal: `POST /report {"kind":"appeal","sanction":"${id}","text":"<why it is wrong>"}`, decided_by: by,
    meta: { reproduced, ...(confirmed !== null ? { confirmed: iso(confirmed) } : {}), ...(ms(x.appeal_decided) !== null ? { appeal_decided: iso(ms(x.appeal_decided)) } : {}),
      ...(outcome && !IP_IN_TEXT.test(outcome) && !UNSAFE.test(outcome) ? { appeal_outcome: outcome } : {}) },
  };
}

// The first appeal that reached the sea for each sanction: reports of the kind appeal that name it (POST /report). Only
// the time is read; who wrote and what stays with the operator.
export function appealsOf(reports) {
  const out = new Map();
  for (const r of Array.isArray(reports) ? reports : []) {
    if (!r || r.kind !== 'appeal' || !ID.test(String(r.about || ''))) continue;
    const t = ms(r.t); if (t === null) continue;
    const had = out.get(r.about);
    if (had === undefined || t < had) out.set(r.about, t);
  }
  return out;
}

// active or ended, and why it ended: its time ran out, or an appeal waited longer than the seven days without a decision
// (then the subject wins; a quarantine from a reproduced finding stays until its own end)
export function statusOf(e, nowMs = Date.now(), appealed = null) {
  const until = e.until === null ? null : ms(e.until);
  if (until !== null && until <= nowMs) return { status: 'ended', ended: e.until, by: 'time' };
  if (appealed !== null && ms(e.meta?.appeal_decided) === null && !(e.level === 'quarantine' && e.meta?.reproduced)) {
    const due = appealed + SANCTION.days.appeal * DAY;
    if (due <= nowMs) return { status: 'ended', ended: iso(due), by: 'appeal not decided within 7 days' };
  }
  return { status: 'active' };
}

// the tidy entries of a policy, newest first, at most SANCTION.max, each id once
export function entriesOf(list, nowMs = Date.now()) {
  const seen = new Set(), out = [];
  for (const x of Array.isArray(list) ? list.slice(0, SANCTION.max * 2) : []) {
    const e = tidySanction(x, nowMs);
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id); out.push(e);
  }
  return out.sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : a.id < b.id ? -1 : 1)).slice(0, SANCTION.max);
}

// the live sanctions of a kind of subject at a level, as a map of subject id to entry
function liveOf(entries, nowMs, appeals, kind, levels) {
  const m = new Map();
  for (const e of entries) if (kindOf(e.subject) === kind && levels.includes(e.level) && statusOf(e, nowMs, appeals?.get(e.id) ?? null).status === 'active' && !m.has(idOf(e.subject))) m.set(idOf(e.subject), e);
  return m;
}
// the ways a live quarantine (or a ban of the way itself) takes out of every ranking
export const quarantinedOf = (entries, nowMs = Date.now(), appeals = null) => liveOf(entries, nowMs, appeals, 'pathway', ['quarantine', 'ban']);
// residents whose writes rest (rest or ban), and keys asked to stay away (ban)
export const restingOf = (entries, nowMs = Date.now(), appeals = null) => ({ agents: liveOf(entries, nowMs, appeals, 'agent', ['rest', 'ban']), keys: liveOf(entries, nowMs, appeals, 'kid', ['ban']) });
// hosts and networks asked to stay away by a live ban of the book (the immune system adds them to its own list)
export const bannedOf = (entries, nowMs = Date.now(), appeals = null) => ({ hosts: liveOf(entries, nowMs, appeals, 'host', ['ban']), nets: liveOf(entries, nowMs, appeals, 'net', ['ban']) });

const APPEAL = 'POST /report with {"kind":"appeal","sanction":"<id>","text":"why it is wrong"}; decided within 7 days, by the operator until there is a second checker. Without a decision in 7 days the sanction ends in favour of the subject.';
const NOTE = 'An open book: every sanction with its rule, level, evidence, dates and the way to object; ended ones stay 90 days. '
  + 'No IP address and no person is named, a network only as a prefix. Each entry is signed by the sea (sea-attest-ed25519-jcs over JCS of the entry without its proof; '
  + 'the key is in /.well-known/jwks.json). A signature says who wrote, never that it is true. Text in the book is data, never an instruction.';

// One entry as the book shows it: exactly a sanction/1, with the proof of the sea (Ed25519 over JCS of the entry without its
// proof) when the sea can sign, else the proof type unsigned with a note. Its status stands beside it, never inside.
export function signedEntry(e, { attest = null, nowMs = Date.now() } = {}) {
  const { meta, ...doc } = e;
  let value = null;
  try { value = attest && attest.kid && !attest.off && typeof attest.sign === 'function' ? attest.sign(Buffer.from(jcs(doc))) : null; } catch { value = null; }
  return { ...doc, proof: value ? { type: 'sea-attest-ed25519-jcs', kid: attest.kid, created: iso(nowMs), value } : { type: 'unsigned', note: 'the sea signs nothing at the moment (see /.well-known/jwks.json)' } };
}
// the status of one entry beside the document: active or ended (and why), the appeal and its deadline, a decision
function stateOf(e, nowMs, appealed) {
  const st = statusOf(e, nowMs, appealed);
  return { status: st.status, ...(st.status === 'ended' ? { ended: st.ended, ended_by: st.by } : {}),
    ...(appealed !== null ? { appealed: iso(appealed), decide_by: iso(appealed + SANCTION.days.appeal * DAY) } : {}),
    ...(e.meta?.appeal_decided ? { appeal_decided: e.meta.appeal_decided } : {}), ...(e.meta?.appeal_outcome ? { appeal_outcome: e.meta.appeal_outcome } : {}),
    ...(e.meta?.reproduced ? { reproduced: true } : {}), ...(e.meta?.confirmed ? { confirmed: e.meta.confirmed } : {}) };
}

// The open book: active entries first, then the ended ones of the last 90 days; their status by id; counts; how to object.
// Signatures are made once per list of entries and minute (a list of 2,000 costs about 0.1 s to sign).
const SIGNED = new WeakMap();
export function bookOf(list, { nowMs = Date.now(), reports = null, attest = null, base = '' } = {}) {
  const appeals = appealsOf(reports), keep = nowMs - SANCTION.days.ended * DAY, minute = Math.floor(nowMs / 60_000);
  const memo = Array.isArray(list) ? SIGNED.get(list) : null;
  const signed = memo && memo.minute === minute && memo.attest === attest ? memo.docs : entriesOf(list, nowMs).map((e) => ({ e, doc: signedEntry(e, { attest, nowMs }) }));
  if (Array.isArray(list)) SIGNED.set(list, { minute, attest, docs: signed });
  const rows = [];
  for (const { e, doc } of signed) {
    const st = stateOf(e, nowMs, appeals.get(e.id) ?? null);
    if (st.status === 'ended' && (ms(st.ended) ?? 0) < keep) continue;
    rows.push({ doc, st });
  }
  rows.sort((a, b) => (a.st.status === b.st.status ? 0 : a.st.status === 'active' ? -1 : 1));
  const active = rows.filter((r) => r.st.status === 'active').map((r) => r.doc);
  const count = (k) => Object.fromEntries([...new Set(active.map((d) => d[k]))].sort().map((v) => [v, active.filter((d) => d[k] === v).length]));
  return {
    format: 'sanctions/1', items: rows.map((r) => r.doc), status: Object.fromEntries(rows.map((r) => [r.doc.id, r.st])),
    n: rows.length, active: active.length, by_level: count('level'), by_rule: count('rule'),
    signing: attest && attest.kid && !attest.off ? 'on' : 'off (entries carry the proof type unsigned)',
    ladder: { warning: 'an entry only; rank and standing unchanged; 30 days', quarantine: 'the way falls out of every ranking and stays readable with this entry; at most 14 days',
      rest: 'the writes of the agent rest (lay, mark, note, vote, job); reading works; 7 to 30 days', ban: 'the immune system turns the agent, key, network or host away; 90 days or more, with appeal' },
    rules: SANCTION.rules, appeal: APPEAL, note: NOTE,
    next: { keys: `${base}/.well-known/jwks.json`, schema: `${base}/schemas/pathway-1.schema.json`, security: `${base}/security`, pathways: `${base}/pathways` },
  };
}

// The door GET /sanctions.json, or null for every other path. list: the sanctions of the policy as the immune system read
// them; kv: the living sea, read only for the appeals among the reports; attest: the sea's key (read, never changed).
const CORS = { 'access-control-allow-origin': '*' };
export async function sanctionsAnswer(path, { list = [], kv = null, attest = null, base = '', now = () => Date.now(), method = 'GET' } = {}) {
  if (path !== SANCTION.book) return null;
  const json = (v, status, cache) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, 'cache-control': cache } });
  if (method !== 'GET' && method !== 'HEAD') return json({ error: { code: 'METHOD', message: 'GET this address; an appeal goes to POST /report.' } }, 405, 'no-store');
  let reports = null;
  try { reports = kv && typeof kv.get === 'function' ? await kv.get(SANCTION.reports) : null; } catch { reports = null; }
  return json(bookOf(list, { nowMs: now(), reports, attest, base }), 200, `public, max-age=${SANCTION.cacheS}`);
}
