// Mare Liberum · what stands on a page that is a program (since 3.282). A leaf: it takes the parser of node/lean.mjs and nothing else.
// The reader keeps the text of a page and leaves out its buttons, fields and menus, because an agent pays for every word. A page that is a program (a playground, a swap,
// a list one writes into) has nothing but these, so it came back empty, with a line that said how to cite it: 29 December 2026, 18 of 58 agents that held our reader against
// their own browser met one. For such a page the controls are the page: their labels, in the order of the screen.
//   what     headings, text, links, buttons, fields with what they ask for, choices; nothing a person does not see
//   when     only where the text of a page is shorter than SCREEN.few words, and nobody asked for a form of their own
//   digits   a number that rolls into place holds every digit from 0 to 9 on top of each other: that is no text
import { parseHtml, attrs, entities } from './lean.mjs';

export const SCREEN = Object.freeze({ few: 30, lines: 160, chars: 9000, choices: 12, note: 'This page is a program and holds hardly any text. What stands on its screen, from top to bottom:' });
const SKIP = new Set('script style noscript template iframe canvas object embed head title audio video map math'.split(' ')), BLOCK = new Set('address article aside blockquote body dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main menu nav ol p pre section summary table tbody td tfoot th thead tr ul label legend'.split(' '));
const one = (s) => entities(String(s ?? '')).replace(/[\s\u00a0\u200b-\u200f\u2060\ufeff]+/g, ' ').trim(), bare = (s) => one(s).replace(/[[\]]/g, '');
const hidden = (el) => { const o = attrs(el); return 'hidden' in o || o['aria-hidden'] === 'true' || /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(o.style || '') || (el.tag === 'input' && /^hidden$/i.test(o.type || '')); };
const said = (el) => { let out = ''; for (const k of el.kids) out += typeof k === 'string' ? k : SKIP.has(k.tag) || hidden(k) ? '' : k.tag === 'img' ? ` ${attrs(k).alt || ''} ` : k.tag === 'svg' ? ` ${/<title[^>]*>([^<]{1,80})/i.exec(k.inner || '')?.[1] || attrs(k)['aria-label'] || ''} ` : BLOCK.has(k.tag) || k.tag === 'br' ? ` ${said(k)} ` : said(k); return out; };
const nameOf = (el) => { const o = attrs(el); return bare(said(el)) || bare(o['aria-label'] || o.title || o.alt || o.value || ''); };
export const ROLLING = /(?:\b|(?<=\s))(?:0\s+1\s+2\s+3\s+4\s+5\s+6\s+7\s+8\s+9(?:\s+|$)|9\s+8\s+7\s+6\s+5\s+4\s+3\s+2\s+1\s+0(?:\s+|$))+/g;

// → { md, words } of the screen, or null where nothing stands on it
export function screenOf(html, base = '') {
  const root = parseHtml(String(html || ''), { max: 1_500_000 }), out = [], seen = new Set(); let line = '', chars = 0, host = ''; try { host = new URL(base).host; } catch {}
  const put = (s, key = s) => { const t = s.replace(ROLLING, ' ').replace(/\s+/g, ' ').trim(); if (t.replace(/^(?:- \[[^\]]*\]|#+)\s*/, '').length < 2 || seen.has(key) || out.length >= SCREEN.lines || chars > SCREEN.chars) return; seen.add(key); chars += t.length; out.push(t); }, end = () => { const t = one(line); line = ''; if (t) put(t); };
  const href = (h) => { try { const u = new URL(entities(h).trim(), base || undefined); return !/^https?:$/.test(u.protocol) ? null : u.host === host ? `${u.pathname}${u.search}` : u.href; } catch { return null; } };
  const walk = (el, depth) => {
    for (const k of el.kids) {
      if (typeof k === 'string') { line += k; continue; } const o = attrs(k), role = (o.role || '').toLowerCase(); if (SKIP.has(k.tag) || hidden(k) || depth > 400) continue;
      if (/^h[1-6]$/.test(k.tag)) { end(); const t = nameOf(k); if (t) put(`${'#'.repeat(Number(k.tag[1]))} ${t}`); continue; }
      if (k.tag === 'button' || /^(?:button|tab|menuitem|switch|option|checkbox|radio)$/.test(role)) { end(); const t = nameOf(k); if (t) put(`- [${/^(?:tab|switch|checkbox|radio)$/.test(role) ? role : 'button'}] ${t.slice(0, 160)}${o['aria-checked'] === 'true' || o['aria-selected'] === 'true' ? ' (on)' : ''}`); continue; }
      if (k.tag === 'input' || k.tag === 'textarea') { end(); const type = (o.type || 'text').toLowerCase(); if (/^(?:submit|button|reset)$/.test(type)) { const t = one(o.value || o['aria-label'] || type); put(`- [button] ${t}`); continue; } const t = one(o['aria-label'] || o.placeholder || o.title || (o.name || '').replace(/[_-]+/g, ' ')); if (t) put(`- [${/^(?:checkbox|radio)$/.test(type) ? type : 'field'}] ${t.slice(0, 160)}${'checked' in o ? ' (on)' : ''}`); continue; }
      if (k.tag === 'select') { end(); const l = k.kids.flatMap((x) => (typeof x === 'string' ? [] : x.tag === 'option' ? [x] : x.kids?.filter((y) => typeof y !== 'string' && y.tag === 'option') || [])).map((x) => bare(said(x))).filter(Boolean); put(`- [choice] ${one(o['aria-label'] || o.name || '')}${l.length ? `: ${l.slice(0, SCREEN.choices).join(', ')}${l.length > SCREEN.choices ? ` and ${l.length - SCREEN.choices} more` : ''}` : ''}`); continue; }
      if (k.tag === 'a' && o.href !== undefined) { const t = nameOf(k), u = href(o.href); if (t && u && !/^#/.test(o.href)) line += ` [${t.slice(0, 120)}](${u}) `; else if (t) line += ` ${t} `; continue; }
      if (k.tag === 'img') { const t = one(o.alt); if (t.length > 2) line += ` [image: ${t.slice(0, 100)}] `; continue; } if (k.tag === 'svg') continue; if (k.tag === 'br') { end(); continue; }
      if (BLOCK.has(k.tag)) { end(); walk(k, depth + 1); end(); } else walk(k, depth + 1);
    }
  };
  walk(root, 0); end(); const md = out.join('\n').replace(/\n(?=#)/g, '\n\n').replace(/^(#[^\n]*)\n/gm, '$1\n\n').trim(), words = md.replace(/\[(?:button|field|choice|tab|switch|checkbox|radio)\]/g, ' ').replace(/\]\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).length; return md ? { md, words } : null;
}

// the page after this one, where the page itself offers it: what is left out as a menu is the only way on for whoever reads a list of ten on every page
const NEXT = /^(?:next|next page|older(?: posts| entries)?|more results|weiter|n(?:ä|ae)chste(?: seite)?|suivant|siguiente|avanti|volgende)$/i;
export function nextPageOf(html, base) {
  const h = String(html || '').slice(0, 1_500_000).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' '), get = (a, k) => { const m = new RegExp(`(?:^|\\s)${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(a); return entities(m?.[1] ?? m?.[2] ?? m?.[3] ?? ''); };
  for (const m of h.matchAll(/<(a|link)\b([^>]*)>(?:([\s\S]{0,240}?)<\/a>)?/gi)) {
    const rel = /(?:^|\s)next(?:\s|$)/i.test(get(m[2], 'rel')), t = one(String(m[3] || '').replace(/<[^>]+>/g, ' ')).replace(/[\s→»›>⟩❯▶]+$/u, '').trim(); if (!rel && !(m[1].toLowerCase() === 'a' && (NEXT.test(t) || NEXT.test(get(m[2], 'aria-label'))))) continue;
    const to = get(m[2], 'href'); if (!to || /^(?:#|javascript:)/i.test(to)) continue; try { const u = new URL(to, base), was = new URL(base); if (/^https?:$/.test(u.protocol) && u.host === was.host && `${u.pathname}${u.search}` !== `${was.pathname}${was.search}`) { u.hash = ''; return u.href; } } catch {}
  }
  return null;
}
