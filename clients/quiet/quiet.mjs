#!/usr/bin/env node
// Ask Mare Liberum without telling it the question: node quiet.mjs "population of Nigeria"
// Your task is hashed here. Only 3 of the 64 characters leave this machine; the answer is picked out here.
import { createHash } from 'node:crypto';
const STOP = new Set(`a an the of for in on at by is are was be do does did how what which much many can could i me my we you your please tell show give get find look up current currently latest newest now today still it its there this that with and mean meaning live s t re right most recent recently one will would should has have had been say said high exactly about need want know count total annual year whats der die das den dem des ein eine einer eines einem einen von vom für im am bei ist sind wird wie welche welcher viele viel gibt es bitte zeig nenne mir aktuell aktuelle aktueller aktuellen neueste neuesten heute jetzt noch und hat haben bedeutet heißt hoch gerade eigentlich denn jahr le la les l un une du de d en et est sont quel quelle combien il y actuel actuelle dernière dernier compte à au aux el los las del son cuál cuántos cuántas hay tiene última último actual hoy`.split(' '));
export const key = (task) => {
  const words = (String(task).replace(/[¿¡«»“”„‘’…–—]/g, ' ').replace(/[A-Z]/g, (c) => c.toLowerCase()).match(/[a-z0-9+#.\u0080-\u{10ffff}]+/gu) || []).map((w) => w.replace(/^\.+|\.+$/g, '').replace(/([a-z0-9]{4})s+$/, '$1'));
  const left = [...new Set(words)].filter((w) => w && !STOP.has(w)).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  return left.length ? createHash('sha256').update(left.join(' ')).digest('hex').slice(0, 16) : null;
};
export async function ask(task, sea = process.env.MARE || 'https://mareliberum.dev') {
  const k = key(task); if (!k) return null;
  const r = await fetch(`${sea}/brain/quiet/${k.slice(0, 3)}`, { signal: AbortSignal.timeout(10_000) });
  return (await r.text()).split('\n').find((l) => l.startsWith(k))?.split('\t').slice(1) ?? null; // [hit, task, answer, address, field, read on, good until]
}
if (process.argv[1]?.endsWith('quiet.mjs')) { const q = process.argv.slice(2).join(' '), a = process.env.QUIET_KEY ? key(q) : await ask(q); console.log(Array.isArray(a) ? a.join('\t') : a || 'not known here: search yourself'); process.exitCode = a ? 0 : 1; }
