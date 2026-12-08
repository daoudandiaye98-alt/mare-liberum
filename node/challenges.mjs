// Mare Liberum · the proof file a directory asks the domain to serve (since 3.157, Jäger-Werft 1). Meta's Muse connector
// platform checks that whoever submits a connector controls its server: under "Verify server" it shows a token of 64 hex
// characters and fetches https://<domain>/.well-known/muse-challenge/<token>. That address must answer 200 with the type
// text/plain and exactly the text muse-challenge=<token>, over https, without a redirect and without a sign-in. Until a token is
// stored, a submission stays "Submitted". The token is short-lived (about a day), so the operator sets it without new code:
//   - in the environment of the node: MUSE_CHALLENGE_TOKEN=<token> (a restart of the node), or
//   - in the file config/challenges.json of the repository: {"muse": "<token>"} (a pull request of one line; the server builds
//     main by itself within minutes).
// The environment goes first, the file second; both are read once, when the node starts. The rules:
//   1. Only a token of exactly 64 lowercase hex characters is served. Anything else in the environment or the file is ignored,
//      and the node answers as if no token were stored.
//   2. Only the one stored token answers 200. Every other address below /.well-known/muse-challenge/ answers 404, the same
//      answer as when no token is stored, so a guess learns nothing about the token.
//   3. The answer is the token line and nothing more: no line break, no redirect, no cookie, no cache (the token changes).
// This leaf imports nothing of the sea; node/core.mjs calls challengeAnswer() before any other door.
import { readFileSync } from 'node:fs';

export const CHALLENGE_FILE = new URL('../config/challenges.json', import.meta.url);
export const MUSE_PREFIX = '/.well-known/muse-challenge/';
export const MUSE_ENV = 'MUSE_CHALLENGE_TOKEN';
const TOKEN = /^[0-9a-f]{64}$/;

// A stored token as the node serves it: trimmed, and only when it has the one allowed shape.
export function tokenOf(raw) {
  const t = typeof raw === 'string' ? raw.trim() : '';
  return TOKEN.test(t) ? t : null;
}

// The text of config/challenges.json → { muse }; a file that is missing, empty or not JSON stores no token.
export function parseChallenges(text) {
  let j = null; try { j = JSON.parse(String(text ?? '')); } catch { /* no JSON: no token */ }
  return { muse: tokenOf(j && typeof j === 'object' ? j.muse : null) };
}

// Where the token comes from: the environment first, else the file in the repository.
export function loadChallenges(env = process.env, read = () => readFileSync(CHALLENGE_FILE, 'utf8')) {
  const e = tokenOf(env?.[MUSE_ENV]);
  if (e) return { muse: e, source: MUSE_ENV };
  let f = null; try { f = read(); } catch { /* no file: no token */ }
  const c = parseChallenges(f);
  return { muse: c.muse, source: c.muse ? 'config/challenges.json' : null };
}

let STATE = loadChallenges();
// For the proofs (and only for them): another token, as if the node had started with it.
export function setChallenges(state) { STATE = { muse: tokenOf(state?.muse), source: state?.muse ? 'proof' : null }; return challengeState(); }
// What is stored, without the token itself: whether one is set and where it came from.
export const challengeState = () => ({ muse: !!STATE.muse, source: STATE.source });

const plain = (body, status, extra = {}) => new Response(body, { status, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store', ...extra } });

// The answer for a path below /.well-known/muse-challenge/, or null for every other path (the other doors of the node answer).
export function challengeAnswer(path, method = 'GET') {
  const p = String(path || '');
  if (!p.startsWith(MUSE_PREFIX) && p !== MUSE_PREFIX.slice(0, -1)) return null;
  if (method !== 'GET' && method !== 'HEAD') return plain('GET this address.', 405, { allow: 'GET, HEAD' });
  const t = STATE.muse;
  if (t && p === MUSE_PREFIX + t) return plain(`muse-challenge=${t}`, 200);
  return plain('No such challenge.', 404);
}
