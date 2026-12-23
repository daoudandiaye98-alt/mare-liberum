// The first screen and the direct ways, in a real browser (3.256, DEEP BLUE): what tools/deepblue-proof.mjs cannot see.
//   node qa/deepblue.mjs --url=http://localhost:8788/ [--vp=390x844] [--reduce=1] [--nojs=1]
// One line of JSON: where the things of the first screen stand (the headline, the try, its button, the way to connect), whether
// they fit the first screen, the order the Tab key walks, the menu opened and closed by keyboard, the dock waiting below the
// first screen, and the page without sideways scroll. ok is true only when every check held; fails names the ones that did not.
import { chromium } from 'playwright-core';
import { proofUA } from './_browser.mjs';
const a = Object.fromEntries(process.argv.slice(2).map((s) => { const [k, ...v] = s.replace(/^--/, '').split('='); return [k, v.join('=') || '1']; }));
const [w, h] = (a.vp || '390x844').split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', proxy: /^https:/.test(a.url || '') && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ userAgent: proofUA(b), viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: a.reduce ? 'reduce' : 'no-preference', hasTouch: w < 800, isMobile: w < 800, javaScriptEnabled: !a.nojs });
const p = await ctx.newPage(), errs = [];
p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/GL Driver Message|Failed to load resource/.test(m.text())) errs.push('error: ' + m.text()); });
await p.goto(a.url, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
const out = { url: a.url, vp: `${w}x${h}`, js: !a.nojs, reduce: !!a.reduce }, fails = [];
const check = (name, ok, said) => { out[name] = said ?? ok; if (!ok) fails.push(name); };
const box = (sel) => p.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), shown: cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05 }; }, sel);
const lang = await p.evaluate(() => document.documentElement.lang);
// the first screen: one headline, the try and its button and the way to connect above the fold, nothing wider than the screen
const h1 = await box('#h1'), q = await box('#sonarq'), go = await box('#sonarf button'), con = await box('.hero-go .ghost'), page = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1s: document.querySelectorAll('h1').length, h1: document.querySelector('h1').textContent, size: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize) }));
check('oneHeadline', page.h1s === 1 && /start over|bei null beginnen/.test(page.h1), page.h1);
check('headlineSize', page.size >= 36 && page.size <= 112, page.size);
check('headlineOnScreen', h1 && h1.top >= 50 && h1.bottom < h && h1.left >= 0 && h1.right <= w, h1 && `${h1.top}-${h1.bottom}`);
check('tryOnFirstScreen', q && go && q.shown && go.shown && go.bottom <= h, go && go.bottom);
check('tryButtonSize', go && go.h >= 44 && go.w >= 44, go && `${go.w}x${go.h}`);
check('connectOnFirstScreen', con && con.shown && (con.bottom <= h || h < 600), con && con.bottom);
check('noSidewaysScroll', page.sw <= page.cw, `${page.sw}/${page.cw}`);
if (!a.nojs) {
  // the dock waits below the first screen and comes with the scroll
  const d0 = await box('#dock'); await p.evaluate(() => scrollTo(0, innerHeight * 1.4)); await p.waitForTimeout(700); const d1 = await box('#dock'); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  check('dockWaits', d0 && !d0.shown && d1 && d1.shown, `${d0?.shown} then ${d1?.shown}`);
  // the Tab key: skip link, the name, (the direct ways on a wide screen), the menu, then the try, its button, connect, the measurements
  const walk = []; for (let i = 0; i < (w >= 800 && w > h ? 14 : 8); i++) { await p.keyboard.press('Tab'); walk.push(await p.evaluate(() => { const el = document.activeElement; return el ? (el.id ? '#' + el.id : el.className && typeof el.className === 'string' && el.className.split(' ')[0] ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + (el.getAttribute('href') ? `[${el.getAttribute('href')}]` : '') : null; })); }
  const at = (s) => walk.findIndex((x) => x && x.startsWith(s)), order = [at('.skip'), at('.brand'), at('.planb'), at('#sonarq'), at('.ghost[/connect]')];
  check('tabOrder', order.every((x, i) => x >= 0 && (!i || x > order[i - 1])), walk.join(' › '));
  const ring = await p.evaluate(() => { const el = document.querySelector('#sonarq'); el.focus(); const cs = getComputedStyle(el); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2; });
  check('focusVisible', ring);
  // the menu by keyboard: Enter opens it, the direct ways stand first with connect leading, Escape closes it and the button has the focus again
  await p.focus('.planb'); await p.keyboard.press('Enter'); await p.waitForTimeout(350);
  const open = await p.evaluate(() => document.querySelector('#plan').matches(':popover-open')), first = await p.evaluate(() => [...document.querySelectorAll('#plan .plan-go a')].map((x) => x.getAttribute('href')));
  check('menuOpens', open); check('menuDirectWays', first[0] === '/connect' && first.includes('/proof') && first.includes('/trust') && first.includes(lang === 'de' ? '/de/preise' : '/pricing') && first.includes('/developers'), first.join(' '));
  const tap = await p.evaluate(() => Math.min(...[...document.querySelectorAll('#plan .plan-go a')].map((x) => x.getBoundingClientRect().height)));
  check('menuTargets', tap >= 44, tap);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  check('menuClosesOnEscape', await p.evaluate(() => !document.querySelector('#plan').matches(':popover-open') && document.activeElement === document.querySelector('.planb')));
  // a place of the journey chosen in the menu closes it and brings the reader there
  await p.click('.planb'); await p.waitForTimeout(300); await p.click('#plan a[href="#proof"]'); await p.waitForTimeout(1500);
  check('menuRoutes', await p.evaluate(() => !document.querySelector('#plan').matches(':popover-open') && Math.abs(document.querySelector('#proof').getBoundingClientRect().top) < innerHeight));
} else {
  // without scripts every word of the first screen and every direct way is there
  const t = await p.evaluate(() => document.body.innerText);
  check('wordsWithoutScript', /start over|bei null beginnen/i.test(t) && /Try Mare free|Mare kostenlos testen/.test(t) && /Limits apply|Nutzungslimits/.test(t));
  check('formWithoutScript', await p.evaluate(() => { const f = document.querySelector('#sonarf'); return f && /\/sonar$/.test(f.getAttribute('action')) && f.method === 'get'; }));
}
check('noErrors', !errs.length, errs.length ? errs.slice(0, 3) : 'none');
console.log(JSON.stringify({ ok: !fails.length, fails, ...out }));
await b.close();
process.exit(fails.length ? 1 : 0);
