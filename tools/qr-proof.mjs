// Mare Liberum · proof of the QR code of its own (3.113, node/qr.mjs): the domain proof's address as a QR code without a package.
// It proves: versions 1 to 10 in byte mode with error correction M; every one of the eight masks; the three finder patterns, the
// timing lines and the dark module; and, where OpenCV is installed (python3 with cv2), that a QR reader reads back every text,
// UTF-8 included. Without OpenCV the read-back is skipped and says so; the rest still holds.
// Runs without the network: node tools/qr-proof.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { qrMatrix, qrSvg } = await import(pathToFileURL(join(ROOT, 'node/qr.mjs')).href);
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const TEXTS = ['HELLO', 'https://mareliberum.dev/proof/example.com/0123456789ab', `https://mareliberum.dev/proof/${'long-name-'.repeat(5)}example.co.uk/abcdefabcdef`, 'x'.repeat(150), 'ü€ Köln '.repeat(12), 'z'.repeat(213)];

console.log('the QR code of its own (3.113)');
await proof('the version grows with the text (1 for a word, up to 10 for 213 bytes); 214 bytes are refused, never cut', async () => {
  assert.equal(qrMatrix('HELLO').version, 1); assert.equal(qrMatrix('z'.repeat(213)).version, 10); assert.throws(() => qrMatrix('z'.repeat(214)), /too long/);
  for (const t of TEXTS) { const q = qrMatrix(t); assert.equal(q.size, q.version * 4 + 17); assert.equal(q.modules.length, q.size); }
});
await proof('the function patterns stand where the standard puts them: three finders, the timing lines, the dark module', async () => {
  for (const t of TEXTS) {
    const { size, modules: m, version } = qrMatrix(t);
    for (const [x, y] of [[0, 0], [size - 7, 0], [0, size - 7]]) { for (let i = 0; i < 7; i++) { assert.ok(m[y][x + i] && m[y + 6][x + i] && m[y + i][x] && m[y + i][x + 6]); } assert.ok(!m[y + 1][x + 1] && m[y + 3][x + 3]); }
    for (let i = 8; i < size - 8; i++) { assert.equal(m[6][i], i % 2 === 0); assert.equal(m[i][6], i % 2 === 0); }
    assert.ok(m[size - 8][8], `the dark module, version ${version}`);
  }
});
await proof('the SVG carries one path of dark modules and a quiet zone of four, its title escaped', async () => {
  const s = qrSvg('https://a.example/?q=<b>&c', { title: 'a <b> & "c"' }), n = qrMatrix('https://a.example/?q=<b>&c').size + 8;
  assert.match(s, new RegExp(`^<svg [^>]*viewBox="0 0 ${n} ${n}"`)); assert.ok(s.includes('<title>a &lt;b&gt; &amp; &quot;c&quot;</title>')); assert.equal((s.match(/<path /g) || []).length, 1);
});
const cv = spawnSync('python3', ['-I', '-c', 'import cv2, numpy'], { encoding: 'utf8' });
if (cv.status !== 0) console.log('  --   a QR reader reads every text back: skipped, OpenCV (python3 cv2) is not installed here');
else await proof('a QR reader (OpenCV) reads back every text, with the mask chosen and with each of the eight masks', async () => {
  const cases = [...TEXTS.map((t) => ({ t, m: qrMatrix(t).modules })), ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ t: TEXTS[1], m: qrMatrix(TEXTS[1], { mask: k }).modules }))].map((c) => ({ t: c.t, m: c.m.map((r) => r.map((x) => (x ? 1 : 0))) }));
  const py = 'import json,sys,numpy as np,cv2\nd=cv2.QRCodeDetector()\nout=[]\nfor c in json.load(sys.stdin):\n  m=np.array(c["m"],dtype=np.uint8)\n  i=np.pad(np.where(m==1,0,255).astype(np.uint8),4,constant_values=255)\n  i=cv2.resize(i,(i.shape[1]*8,i.shape[0]*8),interpolation=cv2.INTER_NEAREST)\n  out.append(d.detectAndDecode(i)[0])\nprint(json.dumps(out))';
  const r = spawnSync('python3', ['-I', '-c', py], { input: JSON.stringify(cases), encoding: 'utf8', maxBuffer: 1 << 24 });
  assert.equal(r.status, 0, r.stderr); const got = JSON.parse(r.stdout);
  cases.forEach((c, i) => assert.equal(got[i], c.t, `case ${i}`));
});
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
