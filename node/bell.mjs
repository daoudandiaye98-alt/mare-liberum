// Mare Liberum · the bell (since 3.237): the node itself rings a phone when money comes in or something stops. No app, no account, no
// service of a third party beyond the push service every browser brings along (Web Push, RFC 8030; VAPID, RFC 8292).
// The push carries no words at all: the phone wakes up and reads the latest line from /bridge/bell.json, which is public anyway.
// Kept: the address the browser gave for its pushes, and nothing about who it belongs to. Gone when the browser says so (404, 410).
import { createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const BELL = Object.freeze({ max: 20, ttl: 6 * 3600, perDay: 24, hosts: /^(?:web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/ });
const b64 = (b) => Buffer.from(b).toString('base64url');
export const okEndpoint = (u) => { try { const x = new URL(String(u)); return x.protocol === 'https:' && !x.port && !x.username && x.href.length <= 900 && BELL.hosts.test(x.hostname) ? x.href : null; } catch { return null; } };
// the signed word that lets a push service know the sender (ES256, valid twelve hours)
export function vapid(jwk, aud, { sub, now = Date.now() }) {
  const head = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), body = b64(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub }));
  return `${head}.${body}.${b64(sign('sha256', Buffer.from(`${head}.${body}`), { key: createPrivateKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }))}`;
}
export const publicKey = (jwk) => b64(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]));

export function createBell({ dir = null, sub = 'https://mareliberum.dev', now = () => Date.now(), fetchFn = globalThis.fetch, log = () => {} } = {}) {
  const f = dir ? join(dir, 'bell.json') : null; let S = null;
  try { if (f && existsSync(f)) S = JSON.parse(readFileSync(f, 'utf8')); } catch { S = null; }
  S ||= { jwk: generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' }), to: [], rung: {} };
  const save = () => { if (!f) return; mkdirSync(dir, { recursive: true }); writeFileSync(`${f}.new`, JSON.stringify(S), { mode: 0o600 }); renameSync(`${f}.new`, f); }; save();
  return {
    key: () => publicKey(S.jwk), phones: () => S.to.length,
    add(endpoint) { const u = okEndpoint(endpoint); if (!u) return { ok: false, why: 'this is not an address of a push service the sea knows' }; if (S.to.some((x) => x.u === u)) return { ok: true, already: true }; if (S.to.length >= BELL.max) return { ok: false, why: `the bell rings for ${BELL.max} at most` }; S.to.push({ u, at: new Date(now()).toISOString() }); save(); return { ok: true }; },
    drop(endpoint) { const n = S.to.length; S.to = S.to.filter((x) => x.u !== String(endpoint)); if (S.to.length !== n) save(); return n !== S.to.length; },
    async ring() {
      const d = new Date(now()).toISOString().slice(0, 10); S.rung = { [d]: (S.rung[d] || 0) + 1 }; if (S.rung[d] > BELL.perDay) return { rang: 0, why: 'it rang often enough today' };
      let rang = 0; for (const x of [...S.to]) { try { const aud = new URL(x.u).origin, r = await fetchFn(x.u, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { ttl: String(BELL.ttl), urgency: 'high', 'content-length': '0', authorization: `vapid t=${vapid(S.jwk, aud, { sub, now: now() })}, k=${publicKey(S.jwk)}` } }); if (r.status === 404 || r.status === 410) S.to = S.to.filter((y) => y.u !== x.u); else if (r.status >= 200 && r.status < 300) rang++; else log('mare_bell', `the push service answered ${r.status}`); } catch (e) { log('mare_bell', e?.message); } }
      save(); return { rang };
    },
  };
}
// what the phone runs when it is rung: read the latest line, show it, open the bridge on a tap
export const WORKER_JS = `self.addEventListener('push',(e)=>{e.waitUntil(fetch('/bridge/bell.json',{cache:'no-store'}).then((r)=>r.json()).then((j)=>{const l=(j.last||[])[0]||{};return self.registration.showNotification(l.title||'Mare Liberum',{body:l.text||'Auf der Brücke steht etwas Neues.',tag:l.t||'mare',icon:'/apple-touch-icon.png',data:{url:'/bridge'}})}).catch(()=>self.registration.showNotification('Mare Liberum',{body:'Auf der Brücke steht etwas Neues.',icon:'/apple-touch-icon.png',data:{url:'/bridge'}})))});
self.addEventListener('notificationclick',(e)=>{e.notification.close();e.waitUntil(clients.openWindow('/bridge'))});
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',(e)=>e.waitUntil(clients.claim()));
`;
export const MANIFEST = JSON.stringify({ name: 'Mare Liberum · Brücke', short_name: 'Brücke', start_url: '/bridge', scope: '/bridge', display: 'standalone', background_color: '#04101c', theme_color: '#030b14', icons: [{ src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] });
export const BUTTON = `<p id="bell-row"><button id="bell" style="font:inherit;font-weight:600;padding:12px 20px;border-radius:12px;border:0;background:#7fd3ff;color:#04101c">🔔 Klingel einschalten</button> <span id="bell-say" class="muted"></span></p><script>(()=>{const b=document.getElementById('bell'),s=document.getElementById('bell-say'),say=(t)=>{s.textContent=t},ios=/iPhone|iPad/.test(navigator.userAgent),app=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(ios&&!app){say('Erst auf „Teilen“, dann „Zum Home-Bildschirm“, dort öffnen und hier tippen.');}
else if(!('serviceWorker'in navigator)||!('PushManager'in window)){b.disabled=true;say('Dieser Browser kann keine Klingel.');}
b.onclick=async()=>{try{if(ios&&!app)return;const p=await Notification.requestPermission();if(p!=='granted')return say('Ohne Erlaubnis bleibt sie stumm.');const k=(await(await fetch('/bridge/bell.json')).json()).key,r=await navigator.serviceWorker.register('/bridge/bell.js',{scope:'/bridge'});await navigator.serviceWorker.ready;const raw=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),(c)=>c.charCodeAt(0)),u=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw}),a=await fetch('/bridge/bell',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:u.endpoint})});say(a.ok?'Sie läutet ab jetzt bei jeder Zahlung und jedem Ausfall.':'Das hat nicht geklappt.');}catch(e){say('Das hat nicht geklappt: '+e.message)}}})()</script>`;
