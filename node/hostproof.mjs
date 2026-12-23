// Mare Liberum · is this host yours? (since 3.256, order OMEGA II P0-H). Until 3.255 anybody could open an 0800 line for any domain: every carried call then
// said "example.com pays this call" although example.com knew nothing of it, and the one free trial of its year was gone. Now a name is given as the payer only
// when its owner has shown that the host is theirs, the way certificates are given out:
//   the file   https://<host>/.well-known/mare-liberum.txt holds the line mare-liberum=<24 letters>, made for this host and by this node alone
//   or DNS     a TXT record of the host holds the same line
// It is looked at when it is asked for, stands for PROOF.days, and says nothing about a person. An address of an inner network is never opened.
import { createHmac } from 'node:crypto';
export const HOSTPROOF = Object.freeze({ file: '/.well-known/mare-liberum.txt', name: 'mare-liberum', days: 180, key: 'hostproof:' });
export const hostWord = (host, secret) => `${HOSTPROOF.name}=${createHmac('sha256', `mare-host|${secret}`).update(String(host).toLowerCase()).digest('hex').slice(0, 24)}`;
export function createHostProof({ kv, secret, read = async () => '', txt = async () => [], now = () => Date.now() }) {
  const K = (h) => `${HOSTPROOF.key}${h}`;
  return {
    how: (host) => ({ why: 'who pays is said on every carried call, so the name of a host is only used when its owner showed that it is theirs', line: hostWord(host, secret), file: `https://${host}${HOSTPROOF.file}`, or_dns: `TXT ${host} "${hostWord(host, secret)}"`, then: 'send the same request again' }),
    async known(host) { const r = await kv.get(K(host)); return r && now() - Date.parse(r.at) < HOSTPROOF.days * 864e5 ? r : null; },
    async check(host) {
      const had = await this.known(host); if (had) return had; const want = hostWord(host, secret), holds = (s) => String(s || '').split(/[\r\n"]+/).some((l) => l.trim() === want);
      const by = holds(await read(`https://${host}${HOSTPROOF.file}`).catch(() => '')) ? 'file' : (await txt(host).catch(() => [])).some((r) => holds([r].flat().join(''))) ? 'dns' : null; if (!by) return null;
      const r = { at: new Date(now()).toISOString(), by }; await kv.set(K(host), r, HOSTPROOF.days * 86_400); return r;
    },
  };
}
