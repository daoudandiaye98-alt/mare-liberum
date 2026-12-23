// Mare Liberum · which letters these bytes are (since 3.251). The reader took every page for UTF-8, and a page in another alphabet of its time came out broken:
// "grunds?tzliche Vorteile" with a sign of doubt for every umlaut, and nothing at all of a Japanese or Russian one. The order is the one browsers follow:
//   a mark at the first bytes · the header of the answer · the page's own <meta charset>, in its first 4,096 bytes · then the bytes themselves: what is sound UTF-8 is UTF-8,
//   and what is not is read as the alphabet its language used before UTF-8, the western one where no language is named
// A name nobody knows falls through to the next step. A page that says one thing and holds sound UTF-8 with letters beyond ASCII is taken at its bytes. No imports.
const LEGACY = { ja: 'shift_jis', ko: 'euc-kr', zh: 'gb18030', 'zh-tw': 'big5', 'zh-hk': 'big5', ru: 'windows-1251', uk: 'windows-1251', bg: 'windows-1251', sr: 'windows-1251', mk: 'windows-1251', be: 'windows-1251', pl: 'iso-8859-2', cs: 'windows-1250', sk: 'windows-1250', hu: 'iso-8859-2', sl: 'iso-8859-2', hr: 'windows-1250', ro: 'iso-8859-2', el: 'windows-1253', tr: 'windows-1254', he: 'windows-1255', ar: 'windows-1256', fa: 'windows-1256', lt: 'windows-1257', lv: 'windows-1257', et: 'windows-1257', vi: 'windows-1258', th: 'windows-874' };
const known = (name) => { const n = String(name || '').trim().replace(/^["']|["']$/g, '').toLowerCase(); if (!n || n.length > 40) return null; try { return new TextDecoder(n).encoding; } catch { return null; } };
const ascii = (b, n) => { let s = ''; for (let i = 0; i < Math.min(n, b.length); i++) s += String.fromCharCode(b[i] & 0x7f); return s; };
// sound: every byte fits UTF-8 (a character cut off at the very end is no fault); beyond: it holds letters beyond ASCII at all
function utf8(b) {
  let beyond = false; for (let i = 0; i < b.length;) { const c = b[i]; if (c < 0x80) { i++; continue; } beyond = true; const n = c >= 0xc2 && c <= 0xdf ? 1 : (c & 0xf0) === 0xe0 ? 2 : c >= 0xf0 && c <= 0xf4 ? 3 : 0; if (!n) return { sound: false, beyond }; if (i + n >= b.length) { for (let k = i + 1; k < b.length; k++) if ((b[k] & 0xc0) !== 0x80) return { sound: false, beyond }; return { sound: true, beyond }; } for (let k = 1; k <= n; k++) if ((b[i + k] & 0xc0) !== 0x80) return { sound: false, beyond }; if ((c === 0xe0 && b[i + 1] < 0xa0) || (c === 0xed && b[i + 1] > 0x9f) || (c === 0xf0 && b[i + 1] < 0x90) || (c === 0xf4 && b[i + 1] > 0x8f)) return { sound: false, beyond }; i += n + 1; }
  return { sound: true, beyond };
}
export function charsetOf(bytes, type = '') {
  const b = bytes; if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return 'utf-8'; if (b[0] === 0xff && b[1] === 0xfe) return 'utf-16le'; if (b[0] === 0xfe && b[1] === 0xff) return 'utf-16be';
  const u = utf8(b); if (u.sound && u.beyond) return 'utf-8'; // no text of another alphabet of more than a few letters is sound UTF-8 by chance
  const said = known(/charset\s*=\s*("[^"]*"|'[^']*'|[^\s;,]+)/i.exec(String(type))?.[1]); if (said && !(said === 'utf-8' && !u.sound)) return said;
  const head = ascii(b, 4096), meta = known(/<meta[^>]{0,200}?charset\s*=\s*["']?\s*([\w:.-]+)/i.exec(head)?.[1] || /<\?xml[^>]{0,120}?encoding\s*=\s*["']([\w:.-]+)/i.exec(head)?.[1]); if (u.sound) return meta === 'iso-2022-jp' ? meta : 'utf-8'; if (meta && !/^utf-(?:8|16)/.test(meta)) return meta;
  const lang = (/<html[^>]{0,300}?\slang\s*=\s*["']?([a-z]{2}(?:-[a-z]{2,4})?)/i.exec(head)?.[1] || '').toLowerCase(); return LEGACY[lang] || LEGACY[lang.slice(0, 2)] || 'windows-1252';
}
export function textOf(bytes, type = '') { const c = charsetOf(bytes, type); try { return new TextDecoder(c).decode(bytes); } catch { return new TextDecoder().decode(bytes); } }
