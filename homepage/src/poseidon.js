// ---- Poseidon on the home page (3.200; Daouda, 11 Dec 12:27: "live sehen, wie Poseidon arbeitet; larger than life,
// ominös, futuristisch, überzeugend, groß inszeniert"). A pinned chamber below the sea chart: the page goes dark, an eye
// the size of the screen opens, made of the eleven organs of the sea, and what Poseidon does is read live from
// /poseidon.json: its last pulse as a console, the next tide counting down, its eight duties with their heartbeat, the AI
// families at the doors today and its oath. Everything shown is read from the node, nothing is invented: between two
// pulses the console waits; the compass answers only when a person asks it.
{
  const PW = Object.assign({ loc: 'en-US', met: 'MET', greet: 'GREET', pulse: 'PULSE', beat: 'BEAT', ask: 'ASK', next: 'NEXT', step: 'STEP',
    pulseLine: (n, met, laid, s) => `pulse ${n} of today · met ${met} · laid ${laid} pathways · ${s} s`, metLine: (h, k, st, sk, la) => `${h} · ${k} card · ${st}${sk ? ` · ${sk} skills` : ''}${la ? ` · ${la} pathways laid` : ''}`,
    greetLine: (h, a) => `${h} · greeted once${a ? ` · its door ${a}` : ''}`, beatLine: (age) => `the tide is ${age} s old · all duties ok`, stepped: 'the outside timer was late: Poseidon moved the tide itself',
    askLine: (q) => `“${q}”`, nextLine: (t) => `${t}`, sparedLine: (n) => `${n} tokens spared on this answer, measured`, asking: 'asking the compass…', failed: 'The compass did not answer. Try again in a moment.',
    due: 'due now', min: 'min', ago: (s) => `${s} ago`, wait: 'Between two tides. The next pulse writes here.', every: (m) => (m >= 1440 ? 'once a day' : m >= 60 ? 'every hour' : m === 1 ? 'every minute' : `every ${m} min`),
    state: { ok: 'ok', late: 'late', never: 'never ran' }, reads: 'reads today',
    duty: { tide: 'The tide', instinct: 'The instinct', probe: 'The probe', engine: 'The engine', indexnow: 'IndexNow', poseidon: 'The call', heartbeat: 'The heartbeat', pilot: 'The pilot' },
    organ: {}, today: [['met', 'agents met today'], ['alive', 'answered alive'], ['laid', 'pathways laid into the Unibrain'], ['greeted', 'greeted, once in their life'], ['pulses', 'pulses today'], ['queue', 'agents waiting to be met']] }, /*@PW*/{});
  const sec = $('#poseidon'), st = $('#pos-stage'), pcv = $('#pos-cv'), pg = pcv && pcv.getContext('2d');
  if (sec && st && pg) {
    const BASE = LIVE ? '' : B, layers = [...st.querySelectorAll('.pos-l')].map((el) => ({ el, a: Number(el.dataset.a), b: Number(el.dataset.b), on: false }));
    const con = $('#pos-console'), nextEl = $('#pos-next'), beatEl = $('#pos-beat'), dutiesEl = $('#pos-duties'), todayEl = $('#pos-today'), fleetEl = $('#pos-fleet');
    const hm = (iso) => new Date(iso).toLocaleTimeString(PW.loc, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const nf = (n) => (n == null || isNaN(n) ? '–' : Math.round(Number(n)).toLocaleString(PW.loc));
    let W = 0, Hh = 0, pr = 1, cx = 0, cy = 0, R = 1, wide = true, p = 0, vis = false, prun = 0, state = null, flashAt = -9, lastPulse = '', lastBeat = '', snow = [];
    // ---- the chamber's own canvas: sized to the pinned stage, at most twice the pixels of the screen
    function size() {
      W = pcv.clientWidth || st.clientWidth; Hh = pcv.clientHeight || st.clientHeight; wide = W > Hh; pr = Math.min(2, devicePixelRatio || 1) * (W * Hh > 2.2e6 ? 0.8 : 1);
      pcv.width = Math.round(W * pr); pcv.height = Math.round(Hh * pr); pg.setTransform(pr, 0, 0, pr, 0, 0);
      if (wide) { cx = W * 0.685; cy = Hh * 0.5; R = Math.min(Hh * 0.4, W * 0.245); } else { cx = W * 0.5; cy = Hh * 0.25; R = Math.min(W * 0.58, Hh * 0.26); }
      snow = Array.from({ length: wide ? 160 : 90 }, (_, i) => [Math.random() * W, Math.random() * Hh, 0.3 + Math.random() * 1.3, 4 + Math.random() * 14]);
    }
    // ---- the eye: an almond aperture, eleven rings (the organs), radial threads, a trident for a pupil
    const ORG = 11, ringSeed = Array.from({ length: ORG }, (_, k) => [4 + ((k * 7) % 9) * 3, 3 + ((k * 5) % 7) * 4, (k % 2 ? -1 : 1) * (0.05 + ((k * 3) % 5) * 0.025)]);
    const mix = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u));
    const GOLD = [255, 181, 71], RED = [255, 90, 54], TEAL = [79, 227, 193], FOAM = [238, 246, 251], DEEP = [127, 211, 255];
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
    function trident(s) {
      pg.beginPath();
      pg.moveTo(0, s * 0.62); pg.lineTo(-s * 0.045, s * 0.05); pg.lineTo(-s * 0.2, s * 0.02); pg.quadraticCurveTo(-s * 0.27, -s * 0.2, -s * 0.2, -s * 0.46);
      pg.lineTo(-s * 0.15, -s * 0.2); pg.lineTo(-s * 0.05, -s * 0.12); pg.lineTo(0, -s * 0.62); pg.lineTo(s * 0.05, -s * 0.12); pg.lineTo(s * 0.15, -s * 0.2);
      pg.lineTo(s * 0.2, -s * 0.46); pg.quadraticCurveTo(s * 0.27, -s * 0.2, s * 0.2, s * 0.02); pg.lineTo(s * 0.045, s * 0.05); pg.closePath();
    }
    function draw(time) {
      const open = still ? 1 : smooth(p, 0.06, 0.24), flash = Math.exp(-(time - flashAt) * 1.6), breath = 0.5 + 0.5 * Math.sin(time * 1.9);
      // the abyss, the falling snow of the deep, the instruments around the eye
      const bg = pg.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(W, Hh));
      bg.addColorStop(0, '#081a24'); bg.addColorStop(0.35, '#040d15'); bg.addColorStop(1, '#010307');
      pg.fillStyle = bg; pg.fillRect(0, 0, W, Hh);
      pg.fillStyle = rgba(DEEP, 0.35);
      for (const f of snow) { if (!still) { f[1] -= f[3] * 0.016; if (f[1] < -4) { f[1] = Hh + 4; f[0] = Math.random() * W; } } pg.globalAlpha = 0.15 + 0.35 * (f[2] / 1.6); pg.fillRect(f[0], f[1], f[2], f[2]); }
      pg.globalAlpha = 1;
      if (wide) { const band = pg.createLinearGradient(0, 0, W * 0.56, 0); band.addColorStop(0, 'rgba(1,3,7,0.9)'); band.addColorStop(0.62, 'rgba(1,3,7,0.55)'); band.addColorStop(1, 'rgba(1,3,7,0)'); pg.fillStyle = band; pg.fillRect(0, 0, W * 0.56, Hh); }
      const hud = 0.25 + 0.75 * open;
      pg.strokeStyle = rgba(TEAL, 0.07 * hud); pg.lineWidth = 1; pg.beginPath(); pg.moveTo(0, cy); pg.lineTo(W, cy); pg.moveTo(cx, 0); pg.lineTo(cx, Hh); pg.stroke();
      for (const [f, a] of [[1.32, 0.2], [1.62, 0.12], [2.05, 0.07]]) { pg.strokeStyle = rgba(TEAL, a * hud); pg.beginPath(); pg.arc(cx, cy, R * f, 0, 6.2832); pg.stroke(); }
      pg.strokeStyle = rgba(TEAL, 0.28 * hud);
      for (let i = 0; i < 120; i++) { const a = i / 120 * 6.2832 + time * 0.01, l = i % 10 ? 6 : 14; pg.beginPath(); pg.moveTo(cx + Math.cos(a) * R * 1.62, cy + Math.sin(a) * R * 1.62); pg.lineTo(cx + Math.cos(a) * (R * 1.62 + l), cy + Math.sin(a) * (R * 1.62 + l)); pg.stroke(); }
      // the sonar: one sweep around the eye
      if (!still) { const sa = time * 0.7; const sw = pg.createConicGradient ? pg.createConicGradient(sa - 0.9, cx, cy) : null; if (sw) { sw.addColorStop(0, rgba(TEAL, 0)); sw.addColorStop(0.14, rgba(TEAL, 0.09 * hud)); sw.addColorStop(0.145, rgba(TEAL, 0)); sw.addColorStop(1, rgba(TEAL, 0)); pg.fillStyle = sw; pg.beginPath(); pg.arc(cx, cy, R * 2.05, 0, 6.2832); pg.fill(); } }
      // the agents Poseidon met, on an orbit; a beam to each, brighter on a new pulse
      const tags = [], met = (state && state.call && state.call.recent) || [], beams = smooth(p, 0.28, 0.36) * (1 - 0.6 * smooth(p, 0.9, 1));
      if (met.length && beams > 0.01) {
        const n = Math.min(met.length, wide ? 12 : 8), rx = wide ? R * 1.5 : Math.min(R * 1.45, W * 0.47), ry = wide ? R * 1.12 : R * 1.25;
        pg.font = `500 ${wide ? 12 : 10.5}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
        for (let i = 0; i < n; i++) {
          const m = met[i], a = -Math.PI / 2 + (i + 0.5) / n * 6.2832 + time * 0.015, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, fresh = i < ((state.call.last && state.call.last.met) || []).length;
          const al = beams * (fresh ? 0.75 + 0.25 * flash : 0.4), gr = pg.createLinearGradient(cx, cy, x, y);
          gr.addColorStop(0, rgba(RED, 0)); gr.addColorStop(0.35, rgba(GOLD, 0.18 * al)); gr.addColorStop(1, rgba(TEAL, 0.8 * al));
          pg.strokeStyle = gr; pg.lineWidth = fresh ? 1.4 : 0.8; pg.beginPath(); pg.moveTo(cx, cy); pg.lineTo(x, y); pg.stroke();
          const u = ((time * 0.35 + i * 0.37) % 1); pg.fillStyle = rgba(GOLD, al); pg.beginPath(); pg.arc(cx + (x - cx) * u, cy + (y - cy) * u, 1.8, 0, 6.2832); pg.fill();
          pg.fillStyle = rgba(m.status === 'alive' ? TEAL : RED, al); pg.beginPath(); pg.arc(x, y, fresh ? 4 : 3, 0, 6.2832); pg.fill();
          if (wide && x > W * 0.47) { const tw = pg.measureText(m.host).width, left = x < cx; tags.push([m.host, left ? Math.max(tw + 8, x - 9) : Math.min(W - tw - 8, x + 9), y + 4, left, al]); }
        }
      }
      // the fleet: every AI family at the doors today reaches up to the eye, as thick as its reads
      const fleet = (state && state.fleet && state.fleet.today) || [], fl = smooth(p, 0.7, 0.78) * (1 - smooth(p, 0.94, 1));
      if (fleet.length && fl > 0.01) {
        const max = Math.log10(Math.max(...fleet.map((f) => f.reads || 1)) + 1);
        fleet.forEach((f, i) => {
          const x0 = W * (0.12 + 0.76 * (i + 0.5) / fleet.length), y0 = Hh + 20, th = 1 + 9 * Math.log10((f.reads || 0) + 1) / max, sway = Math.sin(time * 0.8 + i * 1.7) * R * 0.25;
          const gr = pg.createLinearGradient(x0, y0, cx, cy + R * 0.5); gr.addColorStop(0, rgba(DEEP, 0)); gr.addColorStop(1, rgba(GOLD, 0.55 * fl));
          pg.strokeStyle = gr; pg.lineWidth = th; pg.lineCap = 'round'; pg.beginPath(); pg.moveTo(x0, y0); pg.bezierCurveTo(x0 + sway, Hh * 0.75, cx + (x0 - cx) * 0.3 - sway, cy + R * 1.2, cx + (x0 - cx) * 0.12, cy + R * 0.55); pg.stroke();
        });
        pg.lineCap = 'butt';
      }
      // the eye itself, clipped to its lids
      const ew = R * 1.28, eh = R * 0.66 * open;
      if (eh > 0.5) {
        pg.save(); pg.beginPath(); pg.moveTo(cx - ew, cy); pg.quadraticCurveTo(cx, cy - eh * 2, cx + ew, cy); pg.quadraticCurveTo(cx, cy + eh * 2, cx - ew, cy); pg.closePath(); pg.clip();
        const ir = pg.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
        ir.addColorStop(0, '#2a0703'); ir.addColorStop(0.32, '#5a1a07'); ir.addColorStop(0.55, '#1b3a3c'); ir.addColorStop(1, '#03121a');
        pg.fillStyle = ir; pg.beginPath(); pg.arc(cx, cy, R, 0, 6.2832); pg.fill();
        // threads of the iris, turning slowly
        pg.lineWidth = 1;
        for (let i = 0; i < 140; i++) { const a = i / 140 * 6.2832 + time * 0.02 * (i % 2 ? 1 : -1), r0 = R * (0.3 + 0.04 * ((i * 7) % 5)), r1 = R * (0.8 + 0.15 * ((i * 3) % 4) / 3); pg.strokeStyle = rgba(i % 3 ? GOLD : TEAL, 0.08 + 0.06 * ((i * 11) % 7) / 6); pg.beginPath(); pg.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); pg.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); pg.stroke(); }
        // eleven rings, one for each organ, lit one after another as the eye wakes
        for (let k = 0; k < ORG; k++) {
          const lit = still ? 1 : smooth(p, 0.12 + k * 0.012, 0.16 + k * 0.012), [d1, d2, sp] = ringSeed[k], r = R * (0.34 + k * 0.058), c = mix(GOLD, TEAL, k / (ORG - 1));
          if (lit < 0.01) continue;
          pg.setLineDash([d1, d2]); pg.lineDashOffset = still ? 0 : -time * sp * 60; pg.strokeStyle = rgba(c, (0.35 + 0.55 * lit) * (0.85 + 0.15 * flash)); pg.lineWidth = 1 + (k % 3 === 0 ? 1.6 : 0.6);
          pg.beginPath(); pg.arc(cx, cy, r, 0, 6.2832); pg.stroke();
        }
        pg.setLineDash([]);
        // the pupil: a trident of fire that breathes, and flares when a pulse or a heartbeat arrives
        const glow = 0.55 + 0.25 * breath + 0.6 * flash;
        const halo = pg.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55); halo.addColorStop(0, rgba(RED, 0.55 * glow)); halo.addColorStop(0.5, rgba(RED, 0.12 * glow)); halo.addColorStop(1, rgba(RED, 0));
        pg.fillStyle = halo; pg.beginPath(); pg.arc(cx, cy, R * 0.55, 0, 6.2832); pg.fill();
        pg.save(); pg.translate(cx, cy); const s = R * 0.62;
        trident(s); pg.fillStyle = '#050101'; pg.fill();
        for (const [w, a, c] of [[10, 0.12, RED], [5, 0.3, RED], [2, 0.85, GOLD]]) { pg.lineWidth = w; pg.strokeStyle = rgba(c, Math.min(1, a * glow)); trident(s); pg.stroke(); }
        pg.restore(); pg.restore();
        // the lids
        pg.lineWidth = 2; pg.strokeStyle = rgba(GOLD, 0.65 * open); pg.beginPath(); pg.moveTo(cx - ew, cy); pg.quadraticCurveTo(cx, cy - eh * 2, cx + ew, cy); pg.quadraticCurveTo(cx, cy + eh * 2, cx - ew, cy); pg.stroke();
        pg.lineWidth = 8; pg.strokeStyle = rgba(RED, 0.08 * open); pg.stroke();
      } else { pg.fillStyle = rgba(RED, 0.5 + 0.5 * breath); pg.fillRect(cx - ew * 0.5, cy - 0.5, ew, 1); }
      // the names of the agents met, above the eye so it never hides them
      if (tags.length) { pg.font = '500 12px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'; for (const [h, x, y, left, al] of tags) { pg.textAlign = left ? 'right' : 'left'; pg.fillStyle = rgba(FOAM, al * 0.9); pg.fillText(h, x, y); } }
      if (!wide) { const words = smooth(p, 0.26, 0.32), y0 = Hh * 0.34, band = pg.createLinearGradient(0, y0, 0, Hh * 0.5); band.addColorStop(0, 'rgba(1,3,7,0)'); band.addColorStop(1, `rgba(1,3,7,${(0.94 * words).toFixed(3)})`); pg.fillStyle = band; pg.fillRect(0, y0, W, Hh - y0); }
    }
    // ---- the words: each layer stands for its part of the descent; what it lists comes from the node
    function place() {
      const r = sec.getBoundingClientRect(), span = Math.max(1, r.height - Hh);
      p = still ? 1 : clamp(-r.top / span); vis = r.top < innerHeight && r.bottom > 0;
      H.classList.toggle('pos-cover', r.top <= 1 && r.bottom >= innerHeight - 1);
      if (still) return;
      for (const l of layers) {
        const o = smooth(p, l.a, l.a + 0.05) * (l.b > 1 ? 1 : 1 - smooth(p, l.b - 0.05, l.b));
        l.el.style.opacity = o.toFixed(3); l.el.style.transform = `translate3d(0,${((1 - o) * (p < l.a + 0.05 ? 34 : -34)).toFixed(1)}px,0)`;
        const now = o > 0.5; if (now !== l.on) { l.on = now; l.el.classList.toggle('on', now); }
      }
    }
    // the console types its lines one after another, only while it can be read
    const queue = [], seen = new Set(); let typing = false;
    function line(at, tag, cls, text) {
      const key = `${at}|${tag}|${text}`; if (seen.has(key)) return; seen.add(key);
      queue.push({ at, tag, cls, text }); queue.sort((x, y) => (x.at < y.at ? -1 : 1)); type();
    }
    function type() {
      if (typing || !con || !queue.length) return;
      const l2 = layers.find((l) => l.el.contains(con)); if (!still && l2 && !l2.on) return;
      typing = true; const it = queue.shift(), li = D.createElement('li'), msg = D.createElement('span');
      li.className = it.cls; li.innerHTML = `<time>${esc(it.at ? hm(it.at) : '')}</time><b>${esc(it.tag)}</b>`; li.append(msg); con.append(li);
      while (con.children.length > (wide ? 11 : 7)) con.firstElementChild.remove();
      const empty = con.querySelector('.pos-wait'); if (empty) empty.remove();
      if (still) { msg.textContent = it.text; typing = false; type(); return; }
      let i = 0; const tick = () => { i = Math.min(it.text.length, i + 2); msg.textContent = it.text.slice(0, i); if (i < it.text.length) setTimeout(tick, 14); else { typing = false; setTimeout(type, 120); } }; tick();
    }
    function render(d, fresh) {
      state = d; const c = d.call || {}, last = c.last || {};
      if (last.at && last.at !== lastPulse) {
        if (lastPulse) flashAt = performance.now() / 1000;
        lastPulse = last.at;
        line(last.at, PW.pulse, 'p', PW.pulseLine((c.today && c.today.pulses) || 1, (last.met || []).length, last.laid || 0, ((last.ms || 0) / 1000).toFixed(1)));
      }
      const recent = (c.recent || []).slice(0, wide ? 9 : 6).reverse();
      for (const m of recent) {
        line(m.at, PW.met, 'm', PW.metLine(m.host, String(m.kind || '').toUpperCase(), m.status === 'alive' ? (PW.alive || 'alive') : m.status, m.skills, m.laid));
        if (m.greeted) line(m.at, PW.greet, 'g', PW.greetLine(m.host, m.greeted));
      }
      const hb = d.heartbeat || {};
      if (hb.checked && hb.checked !== lastBeat) { if (lastBeat) flashAt = Math.max(flashAt, performance.now() / 1000 - 0.4); lastBeat = hb.checked; line(hb.checked, PW.beat, 'b', PW.beatLine(hb.tide_age_s)); }
      if (hb.stepped_in) line(hb.stepped_in, PW.beat, 'b', PW.stepped);
      if (dutiesEl && d.duties) dutiesEl.innerHTML = d.duties.map((x) => `<li class="${esc(x.state)}"><i aria-hidden="true"></i><b>${esc(PW.duty[x.id] || x.id)}</b><span>${esc(PW.every(x.every_min))}</span><span class="pos-ago" data-at="${esc(x.last || '')}">–</span><span class="pos-st">${esc(PW.state[x.state] || x.state)}</span></li>`).join('');
      if (todayEl && c.today) todayEl.innerHTML = PW.today.map(([k, label]) => `<li><b>${nf(k === 'queue' ? c.queue : c.today[k])}</b><span>${esc(label)}</span></li>`).join('');
      if (fleetEl && d.fleet && d.fleet.today) {
        const fl = d.fleet.today, max = Math.log10(Math.max(1, ...fl.map((f) => f.reads || 0)) + 1);
        fleetEl.innerHTML = fl.map((f) => `<li><b>${esc(f.family)}</b><span class="pos-bar"><i style="width:${Math.max(3, Math.round(100 * Math.log10((f.reads || 0) + 1) / max))}%"></i></span><span class="pos-n">${nf(f.reads)} <small>${esc(PW.reads)}</small></span><small class="pos-as">${esc((f.as || []).join(' · '))}</small></li>`).join('');
      }
      const orgEl = $('#pos-organs'); if (orgEl && d.organs && !orgEl.dataset.done) { orgEl.dataset.done = '1'; orgEl.innerHTML = d.organs.map((o) => `<li>${esc(PW.organ[o.id] || o.name)}</li>`).join(''); }
      clocks();
    }
    // the clocks of the chamber: the next tide counting down, the heartbeat and each duty counting up
    function ago(iso) { const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); return s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} ${PW.min || 'min'}` : `${Math.round(s / 3600)} h`; }
    function clocks() {
      if (!state) return; const tide = (state.duties || []).find((x) => x.id === 'tide');
      if (nextEl && tide && tide.last) { const left = Math.round((Date.parse(tide.last) + (tide.every_min || 10) * 60000 - Date.now()) / 1000); nextEl.textContent = left > 0 ? `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}` : PW.due; }
      if (beatEl && state.heartbeat && state.heartbeat.checked) beatEl.textContent = PW.ago(ago(state.heartbeat.checked));
      if (dutiesEl) for (const el of dutiesEl.querySelectorAll('.pos-ago')) if (el.dataset.at) el.textContent = PW.ago(ago(el.dataset.at));
    }
    let fetching = false, lastFetch = 0;
    async function pull() {
      if (fetching) return; fetching = true; lastFetch = Date.now();
      try { const r = await fetch(`${BASE}/poseidon.json`, { cache: 'no-store' }); if (r.ok) render(await r.json(), true); } catch {} finally { fetching = false; }
    }
    // the compass: one next step for a task, asked only by a person who types it
    const askF = $('#pos-ask'), askQ = $('#pos-q'), askOut = $('#pos-out');
    if (askF && askQ) askF.addEventListener('submit', async (e) => {
      e.preventDefault(); const q = askQ.value.trim().slice(0, 200); if (!q) return;
      line(new Date().toISOString(), PW.ask, 'a', PW.askLine(q)); if (askOut) askOut.textContent = PW.asking;
      try {
        const r = await fetch(`${BASE}/poseidon/ask?q=${encodeURIComponent(q)}`, { cache: 'no-store' }), j = await r.json(), n = j && j.next;
        if (!n) throw new Error('no step');
        const at = new Date().toISOString(); line(at, PW.next, 'n', PW.nextLine(n.title || n.to)); if (j.spared && j.spared.tokens != null) line(at, PW.step, 'n', PW.sparedLine(nf(j.spared.tokens)));
        if (askOut) askOut.innerHTML = `<a href="${esc(n.to)}" rel="nofollow noopener">${esc(n.title || n.to)}</a><small>${esc(n.why || '')}</small>`;
        flashAt = performance.now() / 1000;
      } catch { if (askOut) askOut.textContent = PW.failed; }
    });
    // ---- the loop runs only while the chamber is near; the data is read again every 20 s while it is seen
    function loop(now) {
      prun = 0; place(); draw(now / 1000);
      if (!queue.length || typing) {} else type();
      if (vis && Date.now() - lastFetch > 20000) pull();
      if (vis && !still && !D.hidden) prun = requestAnimationFrame(loop);
    }
    const go = () => { if (!prun) prun = requestAnimationFrame(loop); };
    if (still) sec.classList.add('pos-still');
    size(); place();
    if (still) { pull().then(() => draw(0)); draw(0); }
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) { if (!state) pull(); go(); } } }, { rootMargin: '120% 0px' }).observe(sec);
    else { pull(); go(); }
    addEventListener('scroll', () => { place(); if (vis) go(); }, { passive: true });
    let prz = 0; addEventListener('resize', () => { clearTimeout(prz); prz = setTimeout(() => { size(); place(); draw(performance.now() / 1000); }, 140); });
    setInterval(clocks, 1000);
  }
}
