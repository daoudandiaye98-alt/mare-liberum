// Mare Liberum · work nobody waits for any more (since 3.250, OMEGA-11). A leaf: node:async_hooks only.
// A cancelled call got no answer, and behind it the sea went on reading pages and asking engines for nobody: up to nine seconds and a part of the day's share of each
// engine. A call now runs with a signal; whoever fetches for it (node/check.mjs grab, node/websearch.mjs, node/sonaropen.mjs) gives that signal along and stops. The rules:
//   only when said a cancellation of the protocol stops it, a lost connection does not: an agent whose patience was shorter than the web asks again at once, and then
//                  finds the answer that was finished meanwhile
//   it throws      a stop is an error of its own, never "the page did not answer": nothing is written down about a page, an engine or a robots.txt that was not to blame
//   only reading   what is written, sent or paid is not stopped half way; a call that brought a payment is not stopped at all
//   only its own   what others wait for too, and what runs behind an answer that has left, goes on (free)
import { AsyncLocalStorage } from 'node:async_hooks';
const als = new AsyncLocalStorage();
export class Stopped extends Error { constructor() { super('nobody waits for this any more'); this.name = 'Stopped'; } }
export const stopRun = (signal, fn) => als.run(signal, fn), free = (fn) => als.run(null, fn);
export const stopSignal = () => als.getStore() || null, stopped = () => !!als.getStore()?.aborted;
export const orStop = () => { if (stopped()) throw new Stopped(); };
// a time limit, and the stop where there is one
export const withStop = (signal) => { const s = als.getStore(); return s ? AbortSignal.any([signal, s]) : signal; };
export const paying = (headers) => ['payment-signature', 'x-payment', 'payment'].some((k) => headers.has(k));
