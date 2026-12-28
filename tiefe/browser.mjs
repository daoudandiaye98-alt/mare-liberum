// Mare Liberum · the deep reader's browser (since 3.272). A leaf: it imports nothing of the sea.
// Many pages hand out an empty shell and write themselves in the reader's browser: the price list of an API, a register of packages, a board of tasks.
// The sea reads what a server sends and got nothing from them (16 of 124 pages agents ask for, measured on 28 December 2026). Here such a page is opened
// in a real browser, and what stands in it afterwards is handed back as markup. Nothing is clicked, nothing is typed, nobody is signed in.
//   createBrowser({ bin, args })        one browser, talked to over a pipe (no port on this machine is opened for it)
//   render(url, { ms, ua, lang })       → { ok, status, final, title, html, ms, asked } or { ok: false, why, status? }
// Every page gets a room of its own (a browser context): no cookie, no storage, no cache is carried from one to the next, and it is thrown away.
// Pictures, films, fonts and downloads are not fetched. A page may ask for 250 files or 20 MB at most. Addresses inside this machine or its network are
// refused here by name and, for whatever a name resolves to, by the firewall of the machine (deploy/tiefe/bootstrap.sh), which this file cannot loosen.
// A page that asks whether a person is there is left closed: that question is not answered for anybody, not even when a browser would answer it by itself (the
// silent questions of a firewall, known by the headers cf-mitigated and x-amzn-waf-action).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const LIMITS = Object.freeze({ ms: 9000, mostMs: 15_000, quietMs: 450, files: 250, bytes: 20_000_000, html: 3_000_000, pages: 120, ageMs: 45 * 60_000 });
export const FLAGS = Object.freeze(['--headless=new', '--remote-debugging-pipe', '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-default-apps', '--disable-sync', '--disable-breakpad', '--disable-client-side-phishing-detection', '--disable-domain-reliability', '--disable-dev-shm-usage', '--mute-audio', '--hide-scrollbars', '--metrics-recording-only', '--password-store=basic', '--use-mock-keychain', '--renderer-process-limit=6', '--disable-features=Translate,MediaRouter,OptimizationHints,InterestFeedContentSuggestions,AutofillServerCommunication,WebRtcHideLocalIpsWithMdns', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--js-flags=--max-old-space-size=384']);
// a page that stands between the reader and the site and asks for proof that a person is there
export const ASKS_FOR_A_PERSON = /just a moment\.\.\.|checking (?:your|if the site) (?:browser|connection)|attention required! \| cloudflare|verify(?:ing)? (?:that )?you are (?:a )?human|are you a robot|client challenge|please enable js and disable any ad blocker|pardon our interruption|access to this page has been denied|human verification|bot verification|security check to access/i;
export const asksForAPerson = (title, text = '') => ASKS_FOR_A_PERSON.test(String(title || '')) || (String(text || '').length < 1200 && (ASKS_FOR_A_PERSON.test(String(text || '')) || /\brecaptcha\b|\bhcaptcha\b|cf-turnstile|captcha-delivery/i.test(String(text || ''))));
// names that lead inwards; what a public name resolves to is the firewall's part
export function outside(u) { let x; try { x = new URL(u); } catch { return false; } if (!/^https?:$/.test(x.protocol)) return false; const h = x.hostname.toLowerCase().replace(/^\[|\]$/g, ''); if (!h || h.includes(':') || /^[\d.]+$/.test(h) || !h.includes('.') || /\.(?:local|localhost|internal|intranet|lan|home|corp|arpa|test|invalid)$/.test(h)) return false; return !x.port || ['80', '443', '8080', '8443'].includes(x.port); }

// what is read out of the page: the document as it stands now, with the insides of open shadow roots where they are shown, without scripts and styles
const TAKE = `(() => { const SKIP = new Set(['SCRIPT','STYLE','NOSCRIPT','TEMPLATE','SVG','CANVAS','VIDEO','AUDIO','OBJECT','EMBED']), VOID = new Set(['AREA','BASE','BR','COL','HR','IMG','INPUT','LINK','META','SOURCE','TRACK','WBR']), KEEP = new Set(['href','src','alt','title','id','class','name','content','property','rel','lang','type','role','aria-label','datetime','colspan','rowspan','itemprop','itemtype','itemscope']);
  const out = []; let size = 0; const put = (s) => { size += s.length; out.push(s); }, esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const walk = (n, d) => { if (size > ${LIMITS.html} || d > 400) return; if (n.nodeType === 3) { put(esc(n.data)); return; } if (n.nodeType !== 1) return; const t = String(n.tagName).toUpperCase(); if (t === 'SCRIPT' && n.type === 'application/ld+json') { put('<script type="application/ld+json">' + n.textContent.slice(0, 60000) + '</' + 'script>'); return; } if (SKIP.has(t)) return;
    const l = t.toLowerCase(); let a = ''; for (const x of n.attributes) if (KEEP.has(x.name) && x.value.length < 2000) a += ' ' + x.name + '="' + x.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'; put('<' + l + a + '>'); if (VOID.has(t)) return;
    if (n.shadowRoot) for (const c of n.shadowRoot.childNodes) walk(c, d + 1); if (t === 'SLOT') { const g = n.assignedNodes(); if (g.length) { for (const c of g) walk(c, d + 1); put('</slot>'); return; } } if (!n.shadowRoot) for (const c of n.childNodes) walk(c, d + 1); put('</' + l + '>'); };
  walk(document.documentElement, 0); return JSON.stringify({ html: '<!doctype html>' + out.join(''), title: document.title.slice(0, 300), final: location.href, text: (document.body ? document.body.innerText : '').slice(0, 1500), n: (document.body ? document.body.innerText.length : 0) }); })()`;
const LENGTH = '(document.body ? document.body.innerText.length : 0)';
const KIND = new Set(['Image', 'Media', 'Font', 'TextTrack', 'Ping', 'CSPViolationReport', 'Prefetch', 'Manifest', 'SignedExchange']);

export function createBrowser({ bin = '/usr/bin/google-chrome-stable', args = [], log = () => {}, now = Date.now, spawnFn = spawn } = {}) {
  let proc = null, home = null, id = 0, buf = Buffer.alloc(0), started = 0, opened = 0, running = 0, starting = null; const wait = new Map(), rooms = new Map(); const st = { starts: 0, rendered: 0, refused: 0, failed: 0, asked_for_a_person: 0 };
  const gone = (why) => { if (!proc) return; const p = proc, h = home; proc = null; home = null; for (const w of wait.values()) w.no(new Error(why)); wait.clear(); for (const r of rooms.values()) r({ method: 'gone' }); rooms.clear(); try { process.kill(-p.pid, 'SIGKILL'); } catch { try { p.kill('SIGKILL'); } catch {} } setTimeout(() => { try { rmSync(h, { recursive: true, force: true }); } catch {} }, 800).unref?.(); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { if (!proc) return no(new Error('the browser is gone')); const n = ++id, t = setTimeout(() => { wait.delete(n); no(new Error(`${method} got no answer`)); }, 20_000); wait.set(n, { ok: (v) => { clearTimeout(t); ok(v); }, no: (e) => { clearTimeout(t); no(e); } }); proc.stdio[3].write(`${JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) })}\0`); });
  async function start() {
    if (proc) return; if (starting) return starting;
    starting = (async () => {
      home = mkdtempSync(join(tmpdir(), 'tiefe-')); const p = spawnFn(bin, [...FLAGS, `--user-data-dir=${home}`, ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], detached: true, env: { PATH: process.env.PATH, HOME: home, LANG: 'en_US.UTF-8', TMPDIR: tmpdir() } }); proc = p; started = now(); opened = 0; buf = Buffer.alloc(0); st.starts++;
      p.on('error', (e) => { log('tiefe_browser', e.message); if (proc === p) gone('the browser did not start'); }); p.on('exit', (c, s) => { if (proc === p) { log('tiefe_browser', `ended (${s || c})`); gone('the browser ended'); } }); p.stdio[3].on('error', () => {});
      p.stdio[4].on('data', (d) => { buf = Buffer.concat([buf, d]); let i; while ((i = buf.indexOf(0)) >= 0) { let m; try { m = JSON.parse(buf.subarray(0, i).toString('utf8')); } catch { m = null; } buf = buf.subarray(i + 1); if (!m) continue; if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (w) m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); } else if (m.sessionId) rooms.get(m.sessionId)?.(m); } });
      await send('Browser.getVersion').then((v) => { st.version = v.product; });
    })().finally(() => { starting = null; }); return starting;
  }
  // a browser that has opened many pages, or stood for long, is put away and a fresh one takes its place, when nobody is inside
  const tired = () => proc && running === 0 && (opened >= LIMITS.pages || now() - started > LIMITS.ageMs);
  async function render(url, { ms = LIMITS.ms, ua, lang = 'en-US,en;q=0.9' } = {}) {
    const t0 = now(), end = t0 + Math.min(LIMITS.mostMs, Math.max(1500, Number(ms) || LIMITS.ms)); if (!outside(url)) { st.refused++; return { ok: false, why: 'not an address of the public web' }; }
    if (tired()) gone('it was put away'); running++; let ctx = null, tgt = null, sid = null;
    try {
      await start(); opened++; ctx = (await send('Target.createBrowserContext', { disposeOnDetach: true })).browserContextId; await send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId: ctx }).catch(() => {});
      tgt = (await send('Target.createTarget', { url: 'about:blank', browserContextId: ctx, width: 1280, height: 2000 })).targetId; sid = (await send('Target.attachToTarget', { targetId: tgt, flatten: true })).sessionId;
      let status = null, type = '', files = 0, bytes = 0, inside = 0, moved = now(), dom = false, main = null, dead = null, over = false, asked = false; const open = new Set();
      rooms.set(sid, (m) => { const p = m.params || {}; switch (m.method) {
        case 'gone': dead = 'the browser ended'; break;
        case 'Fetch.requestPaused': { files++; const top = p.resourceType === 'Document' && p.frameId === main, bad = !outside(p.request.url) || KIND.has(p.resourceType) || (!top && (files > LIMITS.files || bytes > LIMITS.bytes)); if (files > LIMITS.files || bytes > LIMITS.bytes) over = true;
          (p.resourceType === 'Stylesheet' ? send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/css' }, { name: 'access-control-allow-origin', value: '*' }], body: '' }, sid) : bad ? send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }, sid) : send('Fetch.continueRequest', { requestId: p.requestId }, sid)).catch(() => {}); break; }
        case 'Network.requestWillBeSent': if (p.type !== 'WebSocket' && p.type !== 'EventSource') { open.add(p.requestId); moved = now(); } break;
        case 'Network.responseReceived': if (p.type === 'Document' && p.frameId === main) { status = p.response.status; type = p.response.mimeType || ''; const h = Object.fromEntries(Object.entries(p.response.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v).toLowerCase()])); if (h['x-amzn-waf-action'] || h['cf-mitigated']) asked = true; } break;
        case 'Network.dataReceived': bytes += p.encodedDataLength || 0; break;
        case 'Network.loadingFinished': case 'Network.loadingFailed': open.delete(p.requestId); moved = now(); break;
        case 'Page.domContentEventFired': dom = true; moved = now(); break;
        case 'Page.javascriptDialogOpening': send('Page.handleJavaScriptDialog', { accept: false }, sid).catch(() => {}); break;
        case 'Inspector.targetCrashed': dead = 'the page brought its room down'; break;
        default: } });
      const S = (m, p) => send(m, p, sid); main = (await S('Page.getFrameTree')).frameTree.frame.id;
      await Promise.all([S('Page.enable'), S('Network.enable', { maxTotalBufferSize: 1, maxResourceBufferSize: 1 }), S('Inspector.enable').catch(() => {}), S('Fetch.enable', { patterns: [{ urlPattern: '*' }] }), ua ? S('Network.setUserAgentOverride', { userAgent: ua, acceptLanguage: lang }) : null, S('Page.setWebLifecycleState', { state: 'active' }).catch(() => {}), S('Security.setIgnoreCertificateErrors', { ignore: false }).catch(() => {})]);
      const nav = await S('Page.navigate', { url }); if (nav.errorText) { st.failed++; return { ok: false, status, why: /CERT|SSL/.test(nav.errorText) ? 'its certificate does not hold' : /BLOCKED/.test(nav.errorText) ? 'it leads inwards' : /ABORTED/.test(nav.errorText) ? 'it is a file to download, not a page' : `the page did not open (${nav.errorText.replace('net::', '').slice(0, 40)})` }; }
      // ready: the document is there, nobody is fetched any more for a moment, and the text no longer grows; or the time is up
      let last = -1; while (now() < end && !dead && !asked) { await new Promise((r) => setTimeout(r, 120)); if (!dom || (open.size > 1 && now() - moved < 1500 && !over)) continue; if (now() - moved < LIMITS.quietMs) continue; const n = Number((await S('Runtime.evaluate', { expression: LENGTH, returnByValue: true }).catch(() => null))?.result?.value ?? 0); if (n === last && (n > 200 || now() - moved > 1600)) break; last = n; }
      if (dead) { st.failed++; return { ok: false, status, why: dead }; }
      if (asked) { st.asked_for_a_person++; return { ok: false, status, why: 'the site asks whether a person is there; it is left closed', person: true }; }
      const got = await S('Runtime.evaluate', { expression: TAKE, returnByValue: true, timeout: 4000 }), page = JSON.parse(got.result.value); inside = page.n;
      if (!outside(page.final)) { st.refused++; return { ok: false, status, why: 'it led away from the public web' }; }
      if (asksForAPerson(page.title, page.text)) { st.asked_for_a_person++; return { ok: false, status, final: page.final, why: 'the site asks whether a person is there; it is left closed', person: true }; }
      st.rendered++; return { ok: true, status, type, final: page.final, title: page.title, html: page.html.slice(0, LIMITS.html), text_chars: inside, files, kb: Math.round(bytes / 1024), ms: now() - t0, ...(over ? { cut: true } : {}) };
    } catch (e) { st.failed++; return { ok: false, why: String(e?.message || e).slice(0, 140) }; }
    finally { running--; if (sid) rooms.delete(sid); if (tgt) send('Target.closeTarget', { targetId: tgt }).catch(() => {}); if (ctx) send('Target.disposeBrowserContext', { browserContextId: ctx }).catch(() => {}); }
  }
  return { render, start, stop: () => gone('it was asked to stop'), state: () => ({ ...st, up: !!proc, running, opened, minutes: proc ? Math.round((now() - started) / 60_000) : 0 }) };
}
