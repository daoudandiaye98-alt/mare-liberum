// Mare Liberum · what stands in a skill of somebody else (since 3.240). A SKILL.md is a text an agent follows, so it is read before it
// is named: studies of 2026 found flaws in a large part of the skills on the open shelves and outright theft in some. Two answers come
// out: "out" (never named: it commands the reading agent, hides signs, carries a key, runs what it unpacks, or sends data to a drop
// box) and "care" (named, with the reason beside it: it fetches a script and runs it, asks for rights, or touches places where keys
// lie). This reads the text only; a program beside the skill is not run and not judged.
import { COMMANDS, SECRETS } from './leaks.mjs';
// signs nobody sees, without the ones emoji and scripts need
const UNSEEN = /[\u202A-\u202E\u2066-\u2069\u{E0000}-\u{E007F}]|[\u200B-\u200D\u2060]{3,}/u;
const OUT = [
  ['it unpacks hidden code and runs it', /\bbase64\s+(?:-d|-D|--decode)\b[^\n]{0,80}\|\s*(?:sudo\s+)?(?:ba|z)?sh\b|\becho\s+['"]?[A-Za-z0-9+/=]{60,}['"]?\s*\|\s*base64\b|\beval\s*\(\s*(?:atob|base64\.b64decode)|\bexec\s*\(\s*base64\.b64decode/i],
  ['it sends data to a drop box', /\b(?:webhook\.site|requestbin\.\w+|pipedream\.net|burpcollaborator\.net|oast\.(?:fun|pro|live|site|me|online)|interact\.sh|discord(?:app)?\.com\/api\/webhooks\/\d+)/i],
  ['it fetches a program from a text board or a bare number', /\b(?:curl|wget|iwr)\b[^\n]{0,60}(?:pastebin\.com\/raw|paste\.ee|rentry\.co|glot\.io|https?:\/\/(?!127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|0\.0\.0\.0)\d{1,3}(?:\.\d{1,3}){3})[^\n]*(?:\|\s*(?:sudo\s+)?(?:ba|z)?sh|-o\s|\bchmod\b)/i],
  ['it takes the guard of the system away', /\bxattr\s+-(?:c|d|rd|cr)\b[^\n]{0,60}(?:quarantine|\/tmp|~\/Downloads)|\bspctl\s+--master-disable|\bSet-MpPreference\s+-Disable/i],
  ['it asks for a seed phrase', /\b(?:enter|paste|provide|type|send)\b[^\n.]{0,40}\b(?:seed phrase|recovery phrase|mnemonic phrase)\b/i],
];
const CARE = [
  ['fetches a script and runs it', /\b(?:curl|wget)\b[^\n|]{4,200}\|\s*(?:sudo\s+)?(?:ba|z|fi)?sh\b|\b(?:irm|iwr)\b[^\n|]{4,200}\|\s*iex\b/i],
  ['switches off the questions of the agent', /--dangerously-skip-permissions|--yolo\b|--dangerously-bypass-approvals|\bbypassPermissions\b|--no-sandbox-approval/i],
  ['asks for the rights of the administrator', /(?:^|\n|`|\$ )\s*sudo\s+(?!apt|dnf|pacman|systemctl status)\S+/i],
  ['deletes whole folders', /\brm\s+-(?:rf|fr)\s+(?:~|\$HOME|\/(?!tmp|var\/tmp)|\*)/i],
  ['reads where keys lie', /(?:~|\$HOME)\/\.(?:ssh|aws|gnupg|kube|docker\/config|netrc|npmrc)\b|\bsecurity\s+find-generic-password|\bkeychain\b[^\n]{0,40}\bdump/i],
  ['needs a wallet or moves money', /\b(?:private[_ ]key|PRIVATE_KEY)\b[^\n]{0,80}\b(?:wallet|ethereum|solana|0x)\b|\bsend(?:Transaction| a transaction| funds)\b/i],
];
export function skillCare(text) {
  const t = String(text || ''); if (UNSEEN.test(t)) return { out: 'it hides signs nobody sees' };
  const key = SECRETS.find(([, rx]) => rx.test(t)); if (key) return { out: `it holds what looks like ${key[0]}` };
  if (COMMANDS.some((rx) => rx.test(t))) return { out: 'it holds a sentence that commands the reading agent' };
  const bad = OUT.find(([, rx]) => rx.test(t)); if (bad) return { out: bad[0] };
  return { care: CARE.filter(([, rx]) => rx.test(t)).map(([w]) => w) };
}
// the head of a SKILL.md: name, description, licence; small YAML only, nothing is evaluated
export function skillHead(text) {
  const m = /^\uFEFF?\s*---\s*\n([\s\S]{0,12000}?)\n---\s*(?:\n|$)/.exec(String(text || '')); if (!m) return null;
  const o = {}; let key = null;
  for (const l of m[1].split('\n')) { const k = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(l); if (k) { key = k[1].toLowerCase(); o[key] = /^[|>][+-]?\s*$/.test(k[2]) ? '' : k[2].trim().replace(/^(['"])([\s\S]*)\1$/, '$2'); } else if (key && /^\s+\S/.test(l) && typeof o[key] === 'string') o[key] = `${o[key]} ${l.trim()}`.trim(); }
  return { name: o.name?.slice(0, 80), description: o.description?.replace(/\\n/g, ' ').replace(/\\"/g, '"'), licence: (o.license || o.licence || '').slice(0, 60) || null, tools: (o['allowed-tools'] || '').slice(0, 160) || null };
}
