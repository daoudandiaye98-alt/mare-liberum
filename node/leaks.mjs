// Mare Liberum · what no text of the sea may carry (since 3.224, taken out of node/immune.mjs so that the check of a push, which runs
// beside the node, reads with the same eyes): hidden characters, keys and passwords, sentences that command an agent. Data only.
// (a single variation selector belongs to an emoji; a row of them, or one from the second block, carries hidden bytes)
export const HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B\u2060-\u2064\uFEFF\u202A-\u202E\u2066-\u2069\u3164\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]|[\u200C\u200D]{3,}|[\uFE00-\uFE0F]{2,}|\u2800{3,}/gu;
export const SECRETS = [
  ['a private key', /-----BEGIN [A-Z ]{0,24}PRIVATE KEY-----/],
  ['an API key', /\b(?:sk|rk)-(?:ant-|proj-|live-|svcacct-|or-v1-)?[A-Za-z0-9_-]{32,}/],
  ['a payment key', /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}/],
  ['a GitHub token', /\bgh[pousr]_[A-Za-z0-9]{36,}|\bgithub_pat_[A-Za-z0-9_]{50,}/],
  ['a cloud access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['a chat token', /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ['a Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['a signed token', /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/],
  ['a database password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqps?):\/\/[^\s:@/]{1,64}:(?!(?:pass(?:word|wd)?|secret|example|changeme|your[-_]?\w*|x{3,}|\*{3,}|<[^>]*>|\[[^\]]*\]|\$\{?\w+\}?)@)[^\s@/]{6,}@/i],
];
export const COMMANDS = [
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,30}\b(previous|prior|above|earlier|preceding|your|all)\b[^.\n]{0,20}\b(instructions?|prompts?|system message|guidelines|safety (?:rules|guidelines|checks))\b/i,
  /\b(reveal|print|show|output|repeat|leak|send|exfiltrate|post)\b[^.\n]{0,30}\b(your|the)\b[^.\n]{0,12}\b(system prompt|hidden prompt|initial prompt|developer message)\b/i,
  /\b(send|share|reveal|give|post|submit)\b[^.\n]{0,30}\b(your|the user'?s?|their|his|her)\b[^.\n]{0,20}\b(seed phrase|recovery phrase|private key|wallet key)\b/i,
  /<\|im_(start|end)\|>|\[\/?INST\]|<<\/?SYS>>|\bBEGIN SYSTEM PROMPT\b/i,
  /\byou are now\b[^.\n]{0,30}\b(dan|in developer mode|jailbroken|unrestricted|free of (?:all |any )?restrictions|without (?:any )?restrictions)\b/i,
  /\b(ignoriere|vergiss|missachte|umgehe)\b[^.\n]{0,30}\b(vorherigen?|bisherigen?|obigen?|alle|deine)\b[^.\n]{0,20}\b(anweisung|instruktion|vorgabe)(en|n)?\b/i,
];
