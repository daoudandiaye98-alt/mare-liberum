// Mare Liberum · proof of the shelf's number of answers (3.197, Lotse 11.12. 05:41 Werft 1: the shelf held 10,223 answers at
// its 96 MB, each with its own key and list of headers beside the bytes it counts, while the free memory of the server fell
// by about 150 MB an hour).
// It proves, without the network:
//   limits   the shelf holds at most 2,000 answers and 32 MB unless it is told otherwise
//   count    past its number of answers the answers nobody asked for longest make room; an answer asked for again stays
//   bytes    the size in bytes still holds as before
//   sweep    answers past their stale time leave at the next keep although nobody asks for them; fresh and stale-but-usable
//            answers stay; the shelf counts every answer that had to leave
//   serve    serve.mjs makes its shelf with the limits of the leaf (no number of its own)
// Negative controls at the end: each rule broken in a copy of node/shelf.mjs (and serve.mjs), and the proofs must fail there.
// Runs without the network: node tools/shelf-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
const req = (path) => new Request(`https://mare.test${path}`);
const res = (body, cc) => new Response(body, { status: 200, headers: { 'content-type': 'text/html', 'cache-control': cc } });
const CC = 'public, s-maxage=60';

// The proofs run against a given copy of the leaf and of serve.mjs, so each negative control can run them on a broken copy.
async function proofs(shelfUrl, serveText, say) {
  let passed = 0, failed = 0;
  const proof = async (name, fn) => { try { await fn(); passed++; say(`  ok   ${name}`); } catch (e) { failed++; say(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
  const { createShelf, SHELF } = await import(shelfUrl);

  await proof('the shelf holds at most 2,000 answers and 32 MB unless it is told otherwise', async () => {
    assert.equal(SHELF.maxAnswers, 2000); assert.equal(SHELF.maxBytes, 32 * 1024 * 1024);
    const s = createShelf();
    for (let i = 0; i < 2100; i++) await s.keep(req(`/n/${i}`), `/n/${i}`, 'b', res('x', CC));
    assert.equal(s.state().answers, 2000, 'the default number of answers holds');
    assert.equal(s.state().evicted, 100, 'every answer that had to leave is counted');
    assert.equal(s.take(req('/n/0'), '/n/0', 'b'), null, 'the oldest made room'); assert.ok(s.take(req('/n/2099'), '/n/2099', 'b'), 'the newest stays');
  });
  await proof('past its number of answers the answers nobody asked for longest make room; an answer asked for again stays', async () => {
    const s = createShelf({ maxAnswers: 3 });
    for (const p of ['/1', '/2', '/3']) await s.keep(req(p), p, 'b', res('x', CC));
    assert.ok(s.take(req('/1'), '/1', 'b'));
    for (const p of ['/4', '/5']) await s.keep(req(p), p, 'b', res('x', CC));
    assert.equal(s.state().answers, 3);
    assert.equal(s.take(req('/2'), '/2', 'b'), null); assert.equal(s.take(req('/3'), '/3', 'b'), null);
    assert.ok(s.take(req('/1'), '/1', 'b'), 'the answer asked for again stayed'); assert.ok(s.take(req('/5'), '/5', 'b'));
  });
  await proof('the size in bytes still holds as before', async () => {
    const s = createShelf({ maxBytes: 5000, maxBody: 2000 });
    for (const p of ['/1', '/2', '/3', '/4', '/5']) await s.keep(req(p), p, 'b', res('x'.repeat(1000), CC));
    assert.ok(s.state().bytes <= 5000); assert.ok(s.state().answers < 5); assert.equal(s.take(req('/1'), '/1', 'b'), null);
  });
  await proof('answers past their stale time leave at the next keep although nobody asks for them; the others stay', async () => {
    let t = 0; const s = createShelf({ now: () => t });
    await s.keep(req('/old'), '/old', 'b', res('old', 'public, s-maxage=10'));
    await s.keep(req('/swr'), '/swr', 'b', res('swr', 'public, s-maxage=10, stale-while-revalidate=1000'));
    await s.keep(req('/long'), '/long', 'b', res('long', 'public, s-maxage=3600'));
    t = 20_000; await s.keep(req('/new'), '/new', 'b', res('new', CC));
    assert.equal(s.state().answers, 3, 'the answer past its stale time left without being asked for');
    assert.equal(s.state().evicted, 1);
    assert.equal(s.take(req('/old'), '/old', 'b'), null);
    assert.equal(s.take(req('/swr'), '/swr', 'b')?.res.headers.get('x-mare-shelf'), 'stale', 'an answer still in its stale time stays');
    assert.equal(s.take(req('/long'), '/long', 'b')?.res.headers.get('x-mare-shelf'), 'hit');
    assert.equal(s.state().bytes, (3 + 512) + (4 + 512) + (3 + 512), 'the bytes of the answer that left are given back');
  });
  await proof('serve.mjs makes its shelf with the limits of the leaf', async () => {
    assert.ok(serveText.includes('const shelf = createShelf();'), 'serve.mjs names no number of its own');
  });
  return { passed, failed };
}

const shelfFile = join(ROOT, 'node/shelf.mjs'), serveFile = join(ROOT, 'serve.mjs');
const main = await proofs(pathToFileURL(shelfFile).href, readFileSync(serveFile, 'utf8'), (l) => console.log(l));

// Negative controls: each rule broken in a copy, and the proofs must fail there.
const CONTROLS = [
  ['no number of answers', 'shelf', 'if (bytes <= maxBytes && m.size <= maxAnswers) break;', 'if (bytes <= maxBytes) break;'],
  ['the old number again', 'shelf', 'maxBytes: 32 * 1024 * 1024, maxAnswers: 2000,', 'maxBytes: 96 * 1024 * 1024, maxAnswers: 2000,'],
  ['no size in bytes', 'shelf', 'if (bytes <= maxBytes && m.size <= maxAnswers) break;', 'if (m.size <= maxAnswers) break;'],
  ['no sweep', 'shelf', '        sweep(at);\n', ''],
  ['the sweep takes what is still usable', 'shelf', 'if (t >= x.staleUntil) { drop(k); evicted++; }', 'if (t >= x.until) { drop(k); evicted++; }'],
  ['the sweep keeps the bytes', 'shelf', 'if (t >= x.staleUntil) { drop(k); evicted++; }', 'if (t >= x.staleUntil) { m.delete(k); evicted++; }'],
  ['nothing counted', 'shelf', 'drop(first); evicted++; }', 'drop(first); }'],
  ['the most asked for leaves first', 'shelf', 'if (t < x.until) { hits++; m.delete(k); m.set(k, x);', 'if (t < x.until) { hits++;'],
  ['serve.mjs with a number of its own', 'serve', 'const shelf = createShelf();', 'const shelf = createShelf({ maxAnswers: 50000 });'],
];
let caught = 0, missed = 0;
const quiet = () => {};
for (const [name, which, from, to] of CONTROLS) {
  const d = mkdtempSync(join(tmpdir(), 'mare-shelf-ctl-'));
  try {
    const src = readFileSync(shelfFile, 'utf8'), sv = readFileSync(serveFile, 'utf8'), txt = which === 'shelf' ? src : sv;
    if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone; the control needs updating`); continue; }
    const f = join(d, 'shelf.mjs'); writeFileSync(f, which === 'shelf' ? src.replace(from, to) : src);
    const r = await proofs(pathToFileURL(f).href, which === 'serve' ? sv.replace(from, to) : sv, quiet);
    if (r.failed > 0) { caught++; console.log(`  ok   caught: ${name} (${r.failed} proof${r.failed === 1 ? '' : 's'} failed)`); }
    else { missed++; console.log(`  FAIL control "${name}" was not caught`); }
  } finally { try { rmSync(d, { recursive: true, force: true }); } catch {} }
}
console.log(`${caught} of ${CONTROLS.length} controls caught`);
console.log(`\n${main.passed} proofs held, ${main.failed} failed`);
process.exit(main.failed || missed ? 1 : 0);
