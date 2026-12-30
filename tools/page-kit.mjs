// Mare Liberum · a page small enough to stand in a proof (since 30 December 2026): just as much of a browser as the programs need that this node hands to foreign websites (node/frontdeskroutes.mjs
// frontdeskScript). It draws nothing. What it answers for: what stands in the page, what is pressed, what is sent, and that nothing is sent before.
//   const p = pageOf({ url, lang, html: [{ tag, id, name, attrs, kids }], answer: async (url, init) => ({ status, body }) }); p.run(source); await p.rest(); p.press(p.find((e) => e.textContent === 'Senden'))
// Selectors: tag, .class, [name], [name=value], [name*=value], two of them one inside the other, several with a comma. Whatever is asked beyond that throws, so that no proof passes because a word was not understood.
class El {
  constructor(tag, doc) { Object.assign(this, { tagName: String(tag).toUpperCase(), doc, kids: [], attrs: {}, on: {}, style: { props: {}, setProperty(k, v) { this.props[k] = v; } }, hidden: false, disabled: false, value: '', parent: null, shadowRoot: null, text: null }); }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = String(v); }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = String(v); }
  get textContent() { return this.text !== null ? this.text : this.kids.map((k) => k.textContent).join(''); } set textContent(v) { this.kids = []; this.text = String(v); }
  get childNodes() { return this.kids; } get firstChild() { return this.kids[0] || null; }
  get form() { let e = this.parent; while (e && e.tagName !== 'FORM') e = e.parent; return e || null; }
  get parentElement() { return this.parent && this.parent.tagName[0] !== '#' ? this.parent : null; } get placeholder() { return this.attrs.placeholder || ''; } set placeholder(v) { this.attrs.placeholder = String(v); }
  get labels() { const by = this.id ? [...this.doc.documentElement.walk()].filter((e) => e.tagName === 'LABEL' && e.attrs.for === this.id) : [], own = this.closest('label'); return own ? [...by, own] : by; }
  appendChild(k) { if (this.text !== null) { const t = new El('#text', this.doc); t.text = this.text; t.parent = this; this.text = null; if (t.text) this.kids.push(t); } k.remove?.(); this.kids.push(k); k.parent = this; return k; }
  insertAdjacentElement(where, k) { if (where !== 'afterend') throw new Error(`insertAdjacentElement ${where}`); const l = this.parent.kids; l.splice(l.indexOf(this) + 1, 0, k); k.parent = this.parent; return k; }
  remove() { if (!this.parent) return; const l = this.parent.kids, i = l.indexOf(this); if (i >= 0) l.splice(i, 1); this.parent = null; }
  get attributes() { return Object.entries(this.attrs).map(([name, value]) => ({ name, value })); } removeAttribute(k) { delete this.attrs[k]; }
  // (an address is given back whole, as a browser does)
  get src() { const v = this.attrs.src; try { return v ? new URL(v, this.doc.baseURI).href : ''; } catch { return v; } } set src(v) { this.attrs.src = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null; } hasAttribute(k) { return Object.hasOwn(this.attrs, k); }
  addEventListener(k, f) { (this.on[k] ||= []).push(f); }
  fire(k, e = {}) { const ev = { type: k, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...e }; if (typeof this[`on${k}`] === 'function') this[`on${k}`](ev); for (const f of this.on[k] || []) f(ev); return ev; }
  attachShadow() { if (this.shadowRoot) throw new Error('there is one already'); const r = new El('#shadow', this.doc); r.host = this; this.shadowRoot = r; return r; }
  getClientRects() { let e = this; while (e) { if (e.hidden) return []; e = e.parent || e.host || null; } return [1]; }
  focus() { this.doc.activeElement = this; }
  click() { if (this.disabled) return; this.fire('click'); if (this.tagName === 'BUTTON' && this.attrs.type !== 'button' && this.type !== 'button') this.form?.requestSubmit(); }
  requestSubmit() { for (const e of this.walk()) if (e.required && !String(e.value).trim()) return; this.fire('submit'); }
  * walk(deep = false) { for (const k of this.kids) { yield k; yield* k.walk(deep); if (deep && k.shadowRoot) yield* k.shadowRoot.walk(deep); } }
  matches(one) { const m = /^([a-z][a-z0-9]*)?((?:\.[\w-]+|\[[^\]]+\])*)$/i.exec(one); if (!m) throw new Error(`a selector the small page does not know: ${one}`); if (m[1] && this.tagName !== m[1].toUpperCase()) return false; return [...(m[2] || '').matchAll(/\.([\w-]+)|\[([\w-]+)(?:(\*?=)"?([^\]"]*)"?)?\]/g)].every(([, c, k, op, v]) => (c ? this.className.split(/\s+/).includes(c) : !op ? this.hasAttribute(k) || (k === 'type' && this.type) : op === '=' ? (this.getAttribute(k) ?? this[k]) === v : String(this.getAttribute(k) ?? '').includes(v))); }
  querySelectorAll(s) { const out = []; for (const e of this.walk()) if (s.split(',').some((one) => { const l = one.trim().split(/\s+/); if (!e.matches(l.at(-1))) return false; let p = e.parent; for (let i = l.length - 2; i >= 0; i--) { while (p && !p.matches?.(l[i])) p = p.parent; if (!p) return false; p = p.parent; } return true; })) out.push(e); return out; }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  closest(s) { let e = this; while (e && !(e.tagName[0] !== '#' && e.matches(s))) e = e.parent; return e || null; }
}
//   for a program that looks after pictures: p.doc.images, p.changed() when something in the page has changed, p.settle() until its timers and its questions are done
export function pageOf({ url = 'https://shop.example/', lang = 'de', html = [], answer = async () => ({ status: 200, body: {} }) } = {}) {
  const u = new URL(url), doc = { activeElement: null, readyState: 'complete' }, win = { on: {}, addEventListener(k, f) { (this.on[k] ||= []).push(f); } }, sent = [], waits = new Set();
  const make = (tag) => new El(tag, doc), build = ({ tag, attrs = {}, kids = [], text, ...more }) => { const e = make(tag); for (const [k, v] of Object.entries({ ...more, ...attrs })) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; for (const k of kids) e.appendChild(build(k)); return e; };
  const root = make('html'), body = make('body'); root.lang = lang; root.appendChild(body); for (const x of html) body.appendChild(build(x));
  doc.baseURI = url; Object.defineProperty(doc, 'images', { get: () => root.querySelectorAll('img') }); Object.assign(doc, { documentElement: root, body, currentScript: make('script'), createElement: make, createTextNode: (t) => { const e = make('#text'); e.text = String(t); return e; }, querySelectorAll: (s) => root.querySelectorAll(s), querySelector: (s) => root.querySelector(s), getElementById: (id) => [...root.walk()].find((e) => e.id === id) || null, getElementsByName: (n) => [...root.walk()].filter((e) => e.getAttribute('name') === n), on: {}, addEventListener(k, f) { (this.on[k] ||= []).push(f); } });
  const location = { get href() { return u.href; }, get search() { return u.search; }, get pathname() { return u.pathname; }, get hash() { return u.hash; } }, held = (p) => { waits.add(p); p.finally(() => waits.delete(p)); return p; };
  const fetch = (to, init = {}) => { sent.push({ url: String(to), body: init.body === undefined ? null : JSON.parse(init.body), init }); return held(Promise.resolve(answer(String(to), init)).then((r) => ({ status: r.status ?? 200, ok: (r.status ?? 200) < 400, json: async () => r.body }))); };
  const timers = [], setTimeout1 = (f, ms) => { timers.push({ f, ms }); return timers.length; };
  const watch = []; win.MutationObserver = class { constructor(f) { watch.push(f); } observe() {} };
  const every = () => [...root.walk(true)];
  return { doc, win, sent, timers, body, all: every, texts: () => every().filter((e) => e.text !== null && !e.closest('style')).map((e) => e.text),
    run(source) { new Function('window', 'document', 'location', 'navigator', 'fetch', 'setTimeout', 'URLSearchParams', 'MutationObserver', source)(win, doc, location, { language: lang }, fetch, setTimeout1, URLSearchParams, win.MutationObserver); return this; },
    changed() { for (const f of watch) f(); }, async settle() { for (let i = 0; i < 8; i++) { for (const t of timers.splice(0)) t.f(); await this.rest(); } },
    find: (f) => every().find(f) || null, seen: (f) => every().filter((e) => f(e) && e.getClientRects().length), go(hash) { u.hash = hash; for (const f of win.on.hashchange || []) f({}); },
    async rest() { for (let i = 0; i < 6; i++) { await Promise.all([...waits]); await new Promise((r) => setImmediate(r)); } } };
}
