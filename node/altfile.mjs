// Mare Liberum · the product file of a shop (since 30 December 2026): it goes in as it was exported, and a file with the texts comes back.
//   Shopify, BigCommerce, Shopware and others hand out their products as a table (CSV) in which a picture has an address and a text, and take such a table back. So a whole catalogue gets its texts in one go,
//   without an app and without access to the shop.
//   The file is read in the browser of whoever chose it and stays there. What goes out is named on the page: the address of the shop, and of each picture that is to get words its address, the name and the page
//   of its product, the number of its row, and the text that stands there now where that one is to be replaced.
//   Shopify lays everything a file holds over what the shop has: prices, descriptions and stock as they were on the day of the export. So a file of Shopify comes back with five columns only (handle, title,
//   picture, its place, its text), and what is not in a file stays as it is in the shop; five products first, to see that it works. Every other system gets its own file back, in which nothing but the cells for
//   the texts has changed, and the page says that it is to be exported and imported on the same day.
//   A text goes into the row that has this very picture: by the exact address, and by a name for all sizes only where the file and the list leave no doubt.
// csvOf, columnsIn, picturesOf, targetsOf, fillIn, slimOf, wordsOf and bytesOf stand alone: they go into the page as they stand here (altFileScript).
import { ALT, TONGUES, altState, nameOf } from './alttext.mjs';

export const ALTFILE = Object.freeze({ js: `${ALT.path}/file.js`, max: 80 * 1024 * 1024, part: 14_000_000, first: 5 });

// a table: each cell with its value and where it begins and ends in the text, so that one cell can be changed without touching the others. Excel sometimes writes the sign between the cells into a line of its own
// before the table (sep=;): that line is no row
export function csvOf(text) {
  var n = { ',': 0, ';': 0, '\t': 0 }, q = false, start = text.charCodeAt(0) === 0xfeff ? 1 : 0, told = /^"?sep=([,;\t|])"?\r?\n/i.exec(text.slice(start, start + 20)), i, c, sep, rows = [], row = [], a, v, j, len = text.length;
  if (told) start += told[0].length; for (i = start; i < len; i++) { c = text[i]; if (c === '"') q = !q; else if (!q) { if (c === '\n' || c === '\r') break; if (n[c] !== undefined) n[c]++; } }
  sep = told ? told[1] : n['\t'] > n[','] && n['\t'] > n[';'] ? '\t' : n[';'] > n[','] ? ';' : ','; i = start;
  while (i <= len) {
    a = i; v = '';
    if (text[i] === '"') { i++; for (;;) { j = text.indexOf('"', i); if (j < 0) { v += text.slice(i); i = len; break; } v += text.slice(i, j); i = j + 1; if (text[i] === '"') { v += '"'; i++; } else break; } }
    j = i; while (i < len && text[i] !== sep && text[i] !== '\n' && text[i] !== '\r') i++; v += text.slice(j, i); row.push({ v: v, a: a, z: i });
    if (i < len && text[i] === sep) { i++; continue; }
    if (row.length > 1 || row[0].v !== '') rows.push(row); row = []; if (i >= len) break; i += text[i] === '\r' && text[i + 1] === '\n' ? 2 : 1; if (i >= len) break;
  }
  return { sep: sep, rows: rows };
}
// which column holds the address of the picture, its text, the name of the product and what holds the rows of one product together; -1 when there is none. Named as the shop systems name them, else by what stands
// in it. shop: this is a file of Shopify, old or new
export function columnsIn(rows) {
  var head = (rows[0] || []).map(function (c) { return c.v.trim().toLowerCase(); }), find = function (l) { for (var i = 0; i < l.length; i++) if (head.indexOf(l[i]) >= 0) return head.indexOf(l[i]); return -1; }, pic, best = 0, n = [], i, k, out;
  pic = find(['product image url', 'image src', 'cover_media_url', 'cover.media.url', 'internal image url (export)', 'image url', 'image_url', 'image link', 'image_link', 'bild-url', 'bild url', 'bildadresse', 'picture', 'image', 'bild']);
  for (i = 1; i < rows.length && i < 400; i++) for (k = 0; k < rows[i].length; k++) if (/^https?:\/\/[^\s"<>]+\.(?:jpe?g|png|webp|gif|avif)(?:\?\S*)?$/i.test(rows[i][k].v.trim())) n[k] = (n[k] || 0) + 1;
  if (pic < 0 || !n[pic]) { pic = -1; n.forEach(function (x, at) { if (x > best) { best = x; pic = at; } }); }
  out = { pic: pic, alt: find(['image alt text', 'image alt', 'alt text', 'alt-text', 'alt_text', 'image_alt', 'image alt tag', 'cover_media_alt', 'cover.media.alt', 'image description', 'base_image_label', 'image_label', 'alternativtext', 'alternativtexte', 'bildbeschreibung', 'bildtext', 'alt']), title: find(['title', 'name', 'product name', 'product_name', 'titel', 'bezeichnung', 'produktname', 'artikelname', 'artikelbezeichnung']), one: find(['url handle', 'handle', 'slug', 'parent_id', 'product id', 'id']), id: find(['id', 'product id']), place: find(['image position']) };
  out.shop = out.title >= 0 && (head[out.one] === 'handle' || head[out.one] === 'url handle') && (head[pic] === 'image src' || head[pic] === 'product image url'); return out;
}
// the pictures of the file: how many there are, how many have no text (silent), a text that is a code or the name of a file (codes), or nothing but the name of the product (names). list: each address once, with
// the name of its product (it stands in the first row of a product only) and what stands there now. stateOf: altState
export function picturesOf(rows, col, stateOf) {
  var names = {}, last = '', out = { all: 0, silent: 0, codes: 0, names: 0, many: 0, list: [] }, seen = {}, i, r, v, t, k, a, x, kind, flat = function (s) { return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); }, at = function (c) { return c >= 0 && r[c] ? r[c].v.trim() : ''; };
  for (i = 1; i < rows.length; i++) { r = rows[i]; if (at(col.title)) [col.one, col.id].forEach(function (c) { if (at(c) && !names['_' + at(c)]) names['_' + at(c)] = at(col.title); }); }
  for (i = 1; i < rows.length; i++) {
    r = rows[i]; t = at(col.title) || (col.one >= 0 ? names['_' + at(col.one)] || '' : last); if (at(col.title)) last = at(col.title); v = at(col.pic); if (!v) continue; if (!/^https?:\/\/\S+$/i.test(v) || /,https?:/i.test(v)) { if (/https?:\/\//i.test(v)) out.many++; continue; }
    out.all++; a = at(col.alt); kind = !a ? 'silent' : stateOf(a, v) === 'weak' ? 'codes' : t && flat(a) === flat(t) ? 'names' : ''; if (!kind) continue; out[kind]++; k = '_' + v; x = seen[k];
    if (!x) out.list.push(x = seen[k] = { id: String(i), url: v, near: t.slice(0, 200), one: at(col.one) }); if (!x[kind]) x[kind] = a || 1;
  }
  return out;
}
// Which text goes into which row. urls: every address in the file; list: [{ picture, alt, was }] as this node gives it; name: nameOf. Both sides are held together by the exact name of the file, also the one Shopify
// gives it under every host. An address that no row has is a picture in a size of its own (a page shows x_800x.jpg where the file has x.jpg): it counts by the name for all sizes, where only one picture has it
export function targetsOf(urls, list, name) {
  var here = {}, by = {}, wide = {}, i, l, p, k, hit, put = function (o, k, v) { if (o[k] === undefined) o[k] = v; else if (o[k] !== v) o[k] = null; }, plain = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 300); };
  function keys(u, all) { var m = /\/(?:cdn\/shop|s\/files(?:\/\d+)+)\/([^?#]+)/.exec(u), out = [name(u, 0, !all)]; if (m) out.push('shop/' + (all ? m[1].replace(/_(\d{0,5})x(\d{0,5})((?:_crop_\w+)?(?:@\dx)?)(?=\.\w{3,4}$)/, function (w, x, y, z) { return (x || y) && (z || !x || !y || (x > 99 && y > 99)) ? '' : w; }) : m[1])); return out.filter(Boolean).map(function (s) { return '_' + s; }); }
  for (i = 0; i < urls.length; i++) { l = keys(urls[i]); for (k = 0; k < l.length; k++) put(here, l[k], keys(urls[i])[0]); }
  for (i = 0; i < list.length; i++) { p = list[i]; if (p.alt === null || p.alt === undefined) continue; hit = false; l = keys(p.picture); for (k = 0; k < l.length; k++) if (here[l[k]]) { put(by, l[k], p); hit = true; } if (hit) continue; l = keys(p.picture, 1); for (k = 0; k < l.length; k++) if (here[l[k]]) put(wide, l[k], p); }
  // the text for this address, '' for a decoration, null where the cell keeps what it has, undefined where there is none yet. now: what stands in the cell; it is replaced only when it was handed in to be replaced
  return function (u, now) { var l = keys(u), i, p; for (i = 0; i < l.length && !p; i++) p = by[l[i]]; for (i = 0; i < l.length && !p; i++) p = wide[l[i]]; now = plain(now); if (now && !(p && p.was && plain(p.was) === now)) return null; return p ? p.alt : undefined; };
}
// the same file with the texts in it: nothing but the cells for the texts changes. Where the file has no column for them, one is added at the end, and a row that ends early is filled up to there first
export function fillIn(text, csv, col, say) {
  var out = [], from = 0, filled = 0, left = 0, wide = csv.rows[0].length, i, r, c, u, t, end, sep = csv.sep, cell = function (s) { s = String(s).replace(/[\r\n\t]+/g, ' ').replace(/^[\s=+\-@]+/, ''); return s.indexOf('"') >= 0 || s.indexOf(sep) >= 0 || (col.alt >= 0 && text[csv.rows[0][col.alt].a] === '"') ? '"' + s.replace(/"/g, '""') + '"' : s; }, put = function (a, z, s) { out.push(text.slice(from, a), s); from = z; }, till = function (n) { return new Array(Math.max(0, n) + 1).join(sep); };
  for (i = 0; i < csv.rows.length; i++) {
    r = csv.rows[i]; end = r[r.length - 1].z; if (!i) { if (col.alt < 0) put(end, end, sep + 'Image alt text'); continue; }
    c = col.alt >= 0 ? r[col.alt] : null; u = r[col.pic] ? r[col.pic].v.trim() : ''; t = u && /^https?:\/\/\S+$/i.test(u) && !(col.alt < 0 && r.length > wide) ? say(u, c ? c.v : '') : null; if (t) filled++; else if (u && t === undefined) left++;
    if (col.alt < 0) { if (t) put(end, end, till(wide - r.length + 1) + cell(t)); else if (r.length === wide) put(end, end, sep); } else if (t) { if (c) put(c.a, c.z, cell(t)); else put(end, end, till(col.alt - r.length + 1) + cell(t)); }
  }
  out.push(text.slice(from)); return { text: out.join(''), filled: filled, left: left };
}
// a file for Shopify that holds nothing else: of each product that gets a text its handle, its title, and all its pictures with their place and their text. parts: files of at most so many bytes; first: one with
// the first products, to try it
export function slimOf(csv, col, say, most, few) {
  var rows = csv.rows, use = [col.one, col.title, col.pic, col.place, col.alt].filter(function (c, i) { return c >= 0 || i === 4; }), quote = function (s) { s = String(s); return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }, size = function (s) { return new TextEncoder().encode(s).length; };
  var head = use.map(function (c) { return quote(c < 0 ? (rows[0][col.one].v.trim() === 'Handle' ? 'Image Alt Text' : 'Image alt text') : rows[0][c].v.trim()); }).join(',') + '\n', filled = 0, left = 0, products = 0, parts = [], now = '', n = size(head), first = '', i, j, r, u, t, had, title, one, lines, hit, v = function (r, c) { return c >= 0 && r[c] ? r[c].v : ''; };
  for (i = 1; i < rows.length; i = j) {
    one = v(rows[i], col.one).trim(); title = ''; lines = []; hit = 0; for (j = i; j < rows.length && (j === i || v(rows[j], col.one).trim() === one); j++) {
      r = rows[j]; title = title || v(r, col.title); u = v(r, col.pic).trim(); if (!/^https?:\/\/\S+$/i.test(u)) continue; had = v(r, col.alt); t = say(u, had); if (t) hit++; else if (t === undefined) left++;
      lines.push(use.map(function (c) { return c === col.title ? '\u0000' : quote(c === col.alt ? (t ? String(t).replace(/\s+/g, ' ').replace(/^[\s=+\-@]+/, '') : had) : v(r, c)); }));
    }
    if (!hit || !one) continue; filled += hit; products++; lines = lines.map(function (l, k) { return l.map(function (s) { return s === '\u0000' ? (k ? '' : quote(title)) : s; }).join(',') + '\n'; }).join(''); if (products <= few) first += lines;
    t = size(lines); if (now && n + t > most) { parts.push(head + now); now = ''; n = size(head); } now += lines; n += t;
  }
  if (now) parts.push(head + now); return { parts: parts, first: products > few ? head + first : null, filled: filled, left: left, products: products };
}
// Excel writes its tables in the old signs of Windows, or in two bytes for each sign; whoever takes those for UTF-8 loses every umlaut. The file goes back in the signs it came in
export function wordsOf(bytes) { var b = new Uint8Array(bytes); if (b[0] === 0xff && b[1] === 0xfe) return { text: new TextDecoder('utf-16le', { ignoreBOM: true }).decode(b), as: 'utf-16le' }; try { return { text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b), as: 'utf-8' }; } catch (e) { return { text: new TextDecoder('windows-1252').decode(b), as: 'windows-1252' }; } }
export function bytesOf(text, as) {
  var out, i, n, k, at = {}, old; if (as === 'utf-16le') { out = new Uint8Array(text.length * 2); for (i = 0; i < text.length; i++) { n = text.charCodeAt(i); out[2 * i] = n & 255; out[2 * i + 1] = n >> 8; } return out; }
  if (as === 'windows-1252') { old = new TextDecoder('windows-1252'); for (k = 128; k < 256; k++) at[old.decode(new Uint8Array([k]))] = k; out = new Uint8Array(text.length); for (i = 0; i < text.length; i++) { n = text.charCodeAt(i); k = n < 128 ? n : at[text[i]]; if (k === undefined) return new TextEncoder().encode('\ufeff' + text); out[i] = k; } return out; }
  return new TextEncoder().encode(text);
}

const W = {
  de: { read: 'Die Datei wird gelesen.', none: 'In dieser Datei steht keine Spalte mit den Adressen von Bildern. Exportieren Sie Ihre Produkte als CSV, dann passt es.', big: 'Diese Datei ist größer als 80 MB. Teilen Sie sie bitte.', n: '{a} Bilder stehen in der Datei, {b} davon ohne Text.', well: 'Jedes Bild in dieser Datei hat schon einen Text. Gut gemacht.', many: 'In {n} Zeilen stehen mehrere Bilder in einer Zelle, die lassen wir aus.', codes: 'Bei {n} steht nur ein Code oder ein Dateiname. Auch diese beschreiben und ersetzen', names: 'Bei {n} steht nur der Name des Produkts. Auch diese beschreiben und ersetzen', sum: '{n} Bilder werden angemeldet.', nothing: 'So ist kein Bild ausgewählt.', most: 'Auf einmal nehmen wir {n} Bilder. Den Rest holen Sie danach mit einem frischen Export.', go: 'Drei Texte gratis schreiben lassen', send: '{a} von {b} Bildern sind angemeldet.', wait: 'Einen Moment, es geht gleich weiter.', no: 'Das hat nicht geklappt:', site: 'Bitte die Adresse Ihres Shops eintragen.', fetch: 'Die Texte werden geholt.', done: '{a} Texte sind eingesetzt.', slim: '{a} Texte für {n} Produkte sind eingesetzt.', left: '{n} Bilder sind noch ohne Text.', zero: 'Zu den Bildern dieser Datei gibt es hier noch keinen Text.', load: 'Datei mit den Texten laden', first: 'Zuerst laden: eine Probe mit {n} Produkten', all: 'Alle {n} Produkte laden', part: 'Teil {a} von {n} laden', shop: 'Die Datei enthält nur Handle, Titel, Bilder und Bildtexte. Was nicht darin steht, bleibt in Ihrem Shop, wie es ist: Preise, Beschreibungen, Bestand. In Shopify: Produkte, Importieren, und erlauben Sie, dass Produkte mit gleichem Handle überschrieben werden. Nehmen Sie erst die Probe und sehen Sie sich diese Produkte an.', other: 'Ihr Shop übernimmt beim Import alles, was in der Datei steht, auch Preise und Bestand vom Tag des Exports. Nehmen Sie deshalb einen Export von heute und importieren Sie ihn gleich.', added: 'Ihre Datei hatte keine Spalte für Bildtexte. Wir haben eine angehängt, sie heißt „Image alt text“: ordnen Sie sie beim Import zu.', end: '-mit-bildtexten', end1: '-probe', endN: '-teil-' },
  en: { read: 'The file is being read.', none: 'No column of this file holds the addresses of pictures. Export your products as CSV, then it fits.', big: 'This file is larger than 80 MB. Please split it.', n: '{a} pictures stand in the file, {b} of them without a text.', well: 'Every picture in this file has a text already. Well done.', many: 'In {n} rows several pictures stand in one cell, those are left out.', codes: '{n} have only a code or the name of a file. Describe and replace these as well', names: '{n} have only the name of the product. Describe and replace these as well', sum: '{n} pictures will be handed in.', nothing: 'No picture is chosen like this.', most: 'We take {n} pictures at a time. Fetch the rest afterwards with a fresh export.', go: 'Have three texts written for nothing', send: '{a} of {b} pictures are handed in.', wait: 'One moment, it goes on at once.', no: 'That did not work:', site: 'Please enter the address of your shop.', fetch: 'The texts are being fetched.', done: '{a} texts are filled in.', slim: '{a} texts for {n} products are filled in.', left: '{n} pictures are still without a text.', zero: 'There is no text here yet for the pictures of this file.', load: 'Download the file with the texts', first: 'Download first: a trial with {n} products', all: 'Download all {n} products', part: 'Download part {a} of {n}', shop: 'The file holds only handle, title, pictures and their texts. What is not in it stays in your shop as it is: prices, descriptions, stock. In Shopify: Products, Import, and allow products with the same handle to be overwritten. Take the trial first and look at these products.', other: 'Your shop takes over everything that stands in the file, prices and stock of the day of the export included. So take an export of today and import it right away.', added: 'Your file had no column for alt texts. We added one, it is called "Image alt text": match it when you import.', end: '-with-alt-texts', end1: '-trial', endN: '-part-' },
};
export const FILE_WORDS = W;
export function altFileScript(base) {
  const D = JSON.stringify({ b: String(base).replace(/\/+$/, ''), p: ALT.path, k: ALT.named, m: ALTFILE.max, a: ALT.library, s: ALTFILE.part, f: ALTFILE.first, w: W }).replace(/</g, '\\u003c');
  return `/* Mare Liberum, ${base}${ALT.path}: a product file is read here, in your browser, and stays here. */
(function(){"use strict";var D=${D};
${[nameOf, altState, csvOf, columnsIn, picturesOf, targetsOf, fillIn, slimOf, wordsOf, bytesOf].map(String).join('\n')}
function put(s,o,l){return s.replace(/\\{(\\w)\\}/g,function(_,k){return typeof o[k]==="number"?o[k].toLocaleString(l):o[k]})}
function open1(input,say,W){var f=input.files&&input.files[0];if(!f)return Promise.resolve(null);if(f.size>D.m){say(W.big);return Promise.resolve(null)}say(W.read);return f.arrayBuffer().then(function(b){var t=wordsOf(b),c=csvOf(t.text),k=columnsIn(c.rows);if(k.pic<0||c.rows.length<2){say(W.none);return null}return{name:f.name,text:t.text,as:t.as,csv:c,col:k}})}
function ask(url,body){return fetch(url,body?{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(body)}:{headers:{accept:"application/json"}}).then(function(r){if(r.status===429&&Number(r.headers.get("retry-after"))<90)return new Promise(function(ok){setTimeout(ok,1000*(Number(r.headers.get("retry-after"))||5))}).then(function(){return ask(url,body)});return r.json().catch(function(){return null}).then(function(j){if(!r.ok)throw new Error(j&&j.error&&j.error.message||"HTTP "+r.status);return j})})}
var a=document.getElementById("alt-file");if(a)(function(){var L=a.dataset.lang,W=D.w[L]||D.w.en,note=a.querySelector("[role=status]"),go=a.querySelector("button"),pick=a.querySelector("input[type=file]"),got=null,say=function(s){note.textContent=s},boxes=["codes","names"].map(function(k){var l=a.querySelector("label[data-"+k+"]");return{k:k,l:l,i:l.querySelector("input"),s:l.querySelector("span")}});a.hidden=false;go.hidden=true;
function chosen(){var c=boxes[0].i.checked,n=boxes[1].i.checked;return got.pics.list.filter(function(x){return x.silent||(c&&x.codes)||(n&&x.names)}).map(function(x){return{id:x.id,url:x.url,near:x.near,alt:(c&&x.codes)||(n&&x.names)||undefined,page:got.col.shop&&x.one?x.one:undefined,old:true}})}
function count(){var n=chosen().length;go.hidden=!n;say(got.says+" "+(n?put(W.sum,{n:Math.min(n,D.a)},L):W.nothing)+(n>D.a?" "+put(W.most,{n:D.a},L):""))}
boxes.forEach(function(b){b.l.hidden=true;b.i.onchange=function(){if(got)count()}});
pick.onchange=function(){go.hidden=true;got=null;boxes.forEach(function(b){b.l.hidden=true});open1(pick,say,W).then(function(x){if(!x)return;var p=picturesOf(x.csv.rows,x.col,altState);x.pics=p;x.says=put(W.n,{a:p.all,b:p.silent},L)+(p.many?" "+put(W.many,{n:p.many},L):"");if(!p.all){say(W.none+(p.many?" "+put(W.many,{n:p.many},L):""));return}if(!p.list.length){say(W.well);return}
got=x;go.textContent=W.go;boxes.forEach(function(b){if(p[b.k]){b.s.textContent=put(W[b.k],{n:p[b.k]},L);b.i.checked=b.k==="codes";b.l.hidden=false}else b.i.checked=false});count()}).catch(function(e){say(W.no+" "+e.message)})};
a.onsubmit=function(e){e.preventDefault();var site=a.elements.site.value.trim(),l,base;if(!got)return;if(!site){say(W.site);a.elements.site.focus();return}try{base=new URL(/^https?:/i.test(site)?site:"https://"+site).origin}catch(x){say(W.site);return}l=chosen().slice(0,D.a);if(!l.length)return;go.disabled=true;say(W.wait);
l.forEach(function(x){if(x.page)x.page=base+"/products/"+encodeURIComponent(x.page)});var at=0;
function next(j){at+=D.k;var y=j.yours,id=j.job,t=/[?&]t=([\\w-]+)/.exec(y)[1];return function more(){if(at>=l.length){location.href=D.p+"/"+id+"?t="+t+"&new=1&lang="+L;return null}say(put(W.send,{a:at,b:l.length},L));return ask(D.p+"/"+id,{t:t,pictures:l.slice(at,at+D.k)}).then(function(){at+=D.k;return more()})}()}
ask(D.p,{site:base+"/",lang:a.elements.lang.value,from:"file",pictures:l.slice(0,D.k)}).then(next).catch(function(e){go.disabled=false;say(W.no+" "+e.message)})}})();
var f=document.getElementById("alt-fill");if(f)(function(){var L=f.dataset.lang,W=D.w[L]||D.w.en,note=f.querySelector("[role=status]"),pick=f.querySelector("input[type=file]"),like=f.querySelector("a[data-out]"),how=f.querySelector("[data-how]"),made=[],say=function(s){note.textContent=s};f.hidden=false;
function clear(){made.forEach(function(x){URL.revokeObjectURL(x.href);x.parentNode.removeChild(x)});made=[];how.textContent=""}
function offer(bytes,name,end,text){var x=like.cloneNode(true);x.removeAttribute("data-out");x.href=URL.createObjectURL(new Blob([bytes],{type:"text/csv"}));x.download=name.replace(/(\\.\\w{2,4})?$/,function(e){return end+(e||".csv")});x.textContent=text;x.hidden=false;like.parentNode.appendChild(x);made.push(x)}
pick.onchange=function(){clear();open1(pick,say,W).then(function(x){if(!x)return;say(W.fetch);var all=[],at=0,col=x.col;function more(){return ask(f.dataset.list+"&from="+at+"&most=200").then(function(j){all=all.concat(j.pictures);at+=200;return at<j.in_all?more():null})}
return more().then(function(){var urls=x.csv.rows.slice(1).map(function(r){return r[col.pic]?r[col.pic].v.trim():""}).filter(function(u){return/^https?:\\/\\/\\S+$/i.test(u)}),tell=targetsOf(urls,all,nameOf),r=col.shop?slimOf(x.csv,col,tell,D.s,D.f):fillIn(x.text,x.csv,col,tell),left=r.left?" "+put(W.left,{n:r.left},L):"";if(!r.filled){say(W.zero);return}
if(!col.shop){say(put(W.done,{a:r.filled},L)+left);offer(bytesOf(r.text,x.as),x.name,W.end,W.load);how.textContent=W.other+(col.alt<0?" "+W.added:"");return}
say(put(W.slim,{a:r.filled,n:r.products},L)+left);if(r.first)offer(bytesOf(r.first,"utf-8"),x.name,W.end+W.end1,put(W.first,{n:D.f},L));r.parts.forEach(function(p,i){offer(bytesOf(p,"utf-8"),x.name,W.end+(r.parts.length>1?W.endN+(i+1):""),r.parts.length>1?put(W.part,{a:i+1,n:r.parts.length},L):put(W.all,{n:r.products},L))});how.textContent=W.shop})}).catch(function(e){say(W.no+" "+e.message)})}})();
})();
`;
}
// the languages for a list to choose from, each in the language of the page
export const tongueList = (lang) => { const n = new Intl.DisplayNames([lang], { type: 'language' }); return Object.keys(TONGUES).map((k) => [k, n.of(k)]).sort((a, b) => a[1].localeCompare(b[1], lang)); };
