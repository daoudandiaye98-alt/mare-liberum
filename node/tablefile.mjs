// Mare Liberum · a table in the browser of whoever has it (since 30 December 2026), for the workbench (node/table.mjs). CSV, cells pasted out of Excel or Google Sheets, and Excel files as they are: an .xlsx is an
// archive of small XML files, and the one new column goes into the sheet itself, so that formats, formulas and the other sheets stay as they were.
// Every function here stands alone and goes into the page as it stands (node/tablescript.mjs); what they need of the browser (DecompressionStream) this node has too, so the proof runs the very same code.
//   unzipOf(bytes) → { name: file } or null · unpack(file) → bytes (a promise) · zipOf(files, changed) → bytes
//   bookOf(files) → { sheets: [{ name, path }], strings, dates, old } (a promise) · sheetOf(xml, book) → { rows: [[text]], at: [number of the row] }, columns: how many
//   sheetWith(xml, at, first, cells) → the same sheet with columns more · columnsMore(text, csv, cells) → the same CSV with columns more
//   headed(rows) → does the first row hold names
//   speechOf(rows) → which columns a file for translations has (Shopify: Settings, Languages, Export), or null · noText(value, field) → what is no text for a person · cellsIn(text, csv, column, say) → the same CSV with
//   one of its own columns filled · csvFrom(rows) → a new one

export function unzipOf(bytes) {
  var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = b.length, end = -1, out = {}, i, at, count, nl, lo, name, dec = new TextDecoder();
  for (i = n - 22; i >= 0 && i > n - 65558; i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; } if (end < 0) return null;
  count = v.getUint16(end + 10, true); at = v.getUint32(end + 16, true);
  for (i = 0; i < count; i++) {
    if (at + 46 > n || v.getUint32(at, true) !== 0x02014b50) return null; nl = v.getUint16(at + 28, true); lo = v.getUint32(at + 42, true); name = dec.decode(b.subarray(at + 46, at + 46 + nl)); if (lo + 30 > n || v.getUint32(lo, true) !== 0x04034b50) return null;
    out[name] = { how: v.getUint16(at + 10, true), crc: v.getUint32(at + 16, true), size: v.getUint32(at + 20, true), raw: v.getUint32(at + 24, true), time: v.getUint32(at + 12, true) }; lo += 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); if (out[name].size === 0xffffffff || lo + out[name].size > n) return null;
    out[name].data = b.subarray(lo, lo + out[name].size); at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return out;
}
export function unpack(f) { if (!f) return Promise.resolve(null); if (f.how === 0) return Promise.resolve(f.data); if (f.how !== 8 || f.raw > 400000000) return Promise.reject(new Error('zip')); return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (x) { return new Uint8Array(x); }); }
// the same archive; what stands in changed (name → bytes) takes the place of the old file, everything else is handed on as it is packed
export function zipOf(files, changed) {
  var names = Object.keys(files), parts = [], dir = [], at = 0, size = 0, enc = new TextEncoder(), T = [], c, i, k; for (i = 0; i < 256; i++) { c = i; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[i] = c >>> 0; }
  function crcOf(b) { var x = 0xffffffff, j; for (j = 0; j < b.length; j++) x = T[(x ^ b[j]) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; }
  names.forEach(function (name) {
    var f = files[name], neu = changed[name], data = neu || f.data, how = neu ? 0 : f.how, crc = neu ? crcOf(neu) : f.crc, raw = neu ? neu.length : f.raw, nb = enc.encode(name), h = new DataView(new ArrayBuffer(30)), d = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, how, true); h.setUint32(10, f.time, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, raw, true); h.setUint16(26, nb.length, true);
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint16(10, how, true); d.setUint32(12, f.time, true); d.setUint32(16, crc, true); d.setUint32(20, data.length, true); d.setUint32(24, raw, true); d.setUint16(28, nb.length, true); d.setUint32(42, at, true);
    parts.push(new Uint8Array(h.buffer), nb, data); dir.push(new Uint8Array(d.buffer), nb); at += 30 + nb.length + data.length; size += 46 + nb.length;
  });
  var e = new DataView(new ArrayBuffer(22)), all = parts.concat(dir), out, n = 0; e.setUint32(0, 0x06054b50, true); e.setUint16(8, names.length, true); e.setUint16(10, names.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true); all.push(new Uint8Array(e.buffer));
  out = new Uint8Array(at + size + 22); all.forEach(function (p) { out.set(p, n); n += p.length; }); return out;
}
// what the signs of XML stand for, and back
export function plainXml(s) { return String(s).replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));/gi, function (w, d, x, n) { return n ? { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[n.toLowerCase()] : String.fromCodePoint(Math.min(0x10ffff, d ? Number(d) : parseInt(x, 16))); }).replace(/_x000D_/g, ''); }
export function bookOf(files) {
  var text = function (n) { return unpack(files[n]).then(function (b) { return b ? new TextDecoder().decode(b) : ''; }); }, attr = function (s, k) { var m = new RegExp('(?:^|\\s)' + k + '="([^"]*)"').exec(s); return m ? plainXml(m[1]) : null; };
  return Promise.all([text('xl/workbook.xml'), text('xl/_rels/workbook.xml.rels'), text('xl/sharedStrings.xml'), text('xl/styles.xml')]).then(function (t) {
    var to = {}, sheets = [], strings = [], own = {}, dates = [], m, re, xfs; if (!t[0]) return null;
    re = /<(?:\w+:)?Relationship\b([^>]*)>/g; while ((m = re.exec(t[1]))) { var p = attr(m[1], 'Target') || ''; to[attr(m[1], 'Id')] = p.charAt(0) === '/' ? p.slice(1) : 'xl/' + p.replace(/^\.\//, ''); }
    re = /<(?:\w+:)?sheet\b([^>]*)>/g; while ((m = re.exec(t[0]))) { var path = to[attr(m[1], '(?:\\w+:)?id')]; if (path && files[path] && /worksheets\//.test(path) && !/hidden/i.test(attr(m[1], 'state') || '')) sheets.push({ name: attr(m[1], 'name') || '', path: path }); }
    re = /<(?:\w+:)?si\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g; while ((m = re.exec(t[2]))) { var s = '', q, r2 = /<(?:\w+:)?t\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?t>)/g, inner = (m[1] || '').replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, ''); while ((q = r2.exec(inner))) s += q[1] || ''; strings.push(plainXml(s)); }
    // which formats are a day or a time
    re = /<(?:\w+:)?numFmt\b([^>]*)>/g; while ((m = re.exec(t[3]))) own[attr(m[1], 'numFmtId')] = (attr(m[1], 'formatCode') || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '');
    xfs = /<(?:\w+:)?cellXfs\b[^>]*>([\s\S]*?)<\/(?:\w+:)?cellXfs>/.exec(t[3]); re = /<(?:\w+:)?xf\b([^>]*)>/g; while (xfs && (m = re.exec(xfs[1]))) { var id = Number(attr(m[1], 'numFmtId')), code = own[id]; dates.push(code !== undefined ? /[dmyhs]/i.test(code) && !/general|0/i.test(code) : (id >= 14 && id <= 22) || (id >= 45 && id <= 47)); }
    return { sheets: sheets, strings: strings, dates: dates, old: /date1904="(?:1|true)"/.test(t[0]) };
  });
}
export function sheetOf(xml, book) {
  var rows = [], at = [], wide = 0, heads = null, reRow = /<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g, m, n = 0;
  function col(ref) { var c = 0, i; for (i = 0; i < ref.length; i++) { var k = ref.charCodeAt(i); if (k < 65 || k > 90) break; c = c * 26 + k - 64; } return c - 1; }
  function day(v) { var d = Math.floor(v), f = Math.round((v - d) * 86400), p = function (x) { return (x < 10 ? '0' : '') + x; }, clock = p(Math.floor(f / 3600)) + ':' + p(Math.floor(f / 60) % 60) + (f % 60 ? ':' + p(f % 60) : ''), t = new Date(Date.UTC(1899, 11, 30) + (d + (book.old ? 1462 : d < 60 ? 1 : 0)) * 86400000); return d < 1 && !book.old ? clock : t.toISOString().slice(0, 10) + (f ? ' ' + clock : ''); }
  while ((m = reRow.exec(xml))) {
    var r = /(?:^|\s)r="(\d+)"/.exec(m[1]), row = [], reC = /<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g, c, next = 0, some = false, last = null; n = r ? Number(r[1]) : n + 1;
    while ((c = reC.exec(m[2] || ''))) {
      var ref = /(?:^|\s)r="([A-Z]+)\d*"/.exec(c[1]), i = ref ? col(ref[1]) : next, type = (/(?:^|\s)t="(\w+)"/.exec(c[1]) || [])[1] || 'n', s = Number((/(?:^|\s)s="(\d+)"/.exec(c[1]) || [])[1] || 0), v = /<(?:\w+:)?v\b[^>]*>([\s\S]*?)<\/(?:\w+:)?v>/.exec(c[2] || ''), x = ''; next = i + 1; if (i > 16383) continue;
      if (type === 'inlineStr') { var q, reT = /<(?:\w+:)?t\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?t>)/g; while ((q = reT.exec(c[2] || ''))) x += q[1] || ''; x = plainXml(x); }
      else if (v) { x = plainXml(v[1]); if (type === 's') x = book.strings[Number(x)] || ''; else if (type === 'b') x = x === '1' ? 'TRUE' : 'FALSE'; else if (type === 'n' && x !== '' && isFinite(Number(x))) x = book.dates[s] && Number(x) >= 0 && Number(x) < 2958466 ? day(Number(x)) : String(Number(Number(x).toPrecision(15))); }
      while (row.length < i) row.push(''); row[i] = x; if (x !== '') { some = true; last = s; }
    }
    if (some) { rows.push(row); at.push(n); if (row.length > wide) wide = row.length; if (!heads) heads = last; }
  }
  rows.forEach(function (row) { while (row.length < wide) row.push(''); }); return { rows: rows, at: at, columns: wide, style: heads };
}
// cells: one list for each row of at, with the values of the new columns; first: the number of the first new column, counted from 0; style: the look of the last name in the first row, for the new names
export function sheetWith(xml, at, first, cells, style) {
  var by = {}, i, n = 0, name = function (c) { var s = ''; c++; while (c > 0) { s = String.fromCharCode(65 + ((c - 1) % 26)) + s; c = Math.floor((c - 1) / 26); } return s; }, safe = function (s) { return String(s).replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  for (i = 0; i < at.length; i++) by[at[i]] = i;
  return xml.replace(/<(?:\w+:)?dimension\b[^>]*?(?:\/>|>\s*<\/(?:\w+:)?dimension>)/, '').replace(/<((?:\w+:)?)row\b([^>]*?)(\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g, function (whole, p, attrs, rest, inner) {
    var r = /(?:^|\s)r="(\d+)"/.exec(attrs), k, more = ''; n = r ? Number(r[1]) : n + 1; k = by[n]; if (k === undefined || !cells[k]) return whole;
    cells[k].forEach(function (v, j) { if (v === '' || v === null || v === undefined) return; more += '<' + p + 'c r="' + name(first + j) + n + '"' + (k === 0 && style ? ' s="' + style + '"' : '') + ' t="inlineStr"><' + p + 'is><' + p + 't xml:space="preserve">' + safe(v) + '</' + p + 't></' + p + 'is></' + p + 'c>'; });
    return '<' + p + 'row' + attrs.replace(/\s+spans="[^"]*"/, '') + '>' + (inner || '') + more + '</' + p + 'row>';
  });
}
// Shopify hands out what a shop says as one row for each text and language, with an empty column for what is missing, and takes the same file back
export function speechOf(rows) { var head = (rows[0] || []).map(function (c) { return String(c).replace(/^\ufeff/, '').trim().toLowerCase(); }), o = { from: head.indexOf('default content'), into: head.indexOf('translated content'), lang: head.indexOf('locale'), field: head.indexOf('field'), status: head.indexOf('status') }; return o.from >= 0 && o.into >= 0 && o.lang >= 0 && o.field >= 0 ? o : null; }
// the address of a page (a new one leads nowhere without a redirect, and Shopify makes none for other languages), numbers, colours, links, ids, files, and what only a program reads
export function noText(v, field) {
  var t = String(v).trim(); if (/^handle$/i.test(String(field).trim()) || !/\p{L}{2}/u.test(t) || /^(?:https?:|gid:|shopify:|mailto:|tel:|data:|\/|#)\S*$/i.test(t) || /^(?:true|false|null)$/i.test(t) || /^[\w%-]+\.(?:jpe?g|png|webp|gif|avif|svg|pdf|mp4|mov)$/i.test(t)) return true;
  if (/^[[{]/.test(t)) try { return typeof JSON.parse(t) === 'object'; } catch (e) { return false; } return false;
}
// nothing but the cells of this one column changes. No sign stands before a formula here: the file goes back into the shop, and there it would be read
export function cellsIn(text, csv, col, say) {
  var out = [], from = 0, sep = csv.sep, i, r, c, v, end; function cell(s, was) { s = String(s); return was || s.indexOf(sep) >= 0 || /["\n\r]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  for (i = 1; i < csv.rows.length; i++) { v = say(i - 1); if (v === null || v === undefined || v === '') continue; r = csv.rows[i]; c = r[col]; end = r[r.length - 1].z; if (c) { out.push(text.slice(from, c.a), cell(v, text[c.a] === '"')); from = c.z; } else { out.push(text.slice(from, end), new Array(col - r.length + 2).join(sep), cell(v)); from = end; } }
  out.push(text.slice(from)); return out.join('');
}
export function csvFrom(rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v === null || v === undefined ? '' : v); return /[",\n\r]/.test(v) || /^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n') + '\n'; }
// a cell that a table program would run as a formula is handed on as text
export function columnsMore(text, csv, cells) {
  var out = [], from = 0, wide = 0, sep = csv.sep, cell = function (v) { var s = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+(?:[.,]\d+)*$/.test(s)) s = "'" + s; return s.indexOf(sep) >= 0 || /["\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  csv.rows.forEach(function (r) { if (r.length > wide) wide = r.length; });
  csv.rows.forEach(function (r, i) { var end = r[r.length - 1].z; out.push(text.slice(from, end), new Array(wide - r.length + 1).join(sep), sep, (cells[i] || []).map(cell).join(sep)); from = end; }); out.push(text.slice(from)); return out.join('');
}
// the first row holds names when most of its cells are filled, none of them is long, a number or an address, none stands there twice, and it does not look like the row below it
export function headed(rows) { var h = rows[0] || [], seen = {}, n = 0, ok = h.every(function (c) { var s = String(c).trim(), k = '_' + s.toLowerCase(); if (!s) return true; n++; if (s.length > 60 || /^[\d.,\s%€$£+-]+$|^https?:|@\w/.test(s) || seen[k]) return false; seen[k] = 1; return true; }); return rows.length > 1 && ok && n > 0 && n * 2 >= h.length; }
