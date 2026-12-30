// Mare Liberum · the helper that holds the whole handbooks (see fulltext.mjs): it keeps the texts in a memory of its own and searches them there, so the node never stands still for it
import { parentPort, workerData } from 'node:worker_threads';
import { createShelf } from './fulltext.mjs';
const shelf = createShelf({ hold: workerData?.hold });
parentPort.on('message', ({ n, op, args }) => { try { parentPort.postMessage({ n, ok: shelf[op](...args) ?? null }); } catch (e) { parentPort.postMessage({ n, err: String(e?.message || e).slice(0, 200) }); } });
