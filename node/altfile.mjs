// Mare Liberum · the product file of a shop (since 30 December 2026): the same file comes back with the texts in it.
//   Shopify, BigCommerce, Shopware and others hand out their products as a table (CSV) in which a picture has an address and a text, and take the same table back. So a whole catalogue gets its texts in one go,
//   without an app and without access to the shop.
//   The file is read in the browser of whoever chose it and stays there. What goes out are the addresses of the pictures whose text is empty, and the name of the product beside each. What was written is laid into
//   the very cells that were empty; every other sign of the file stays as it was.
// csvOf, columnsIn, picturesOf and fillIn stand alone: they go into the page as they stand here (altFileScript).
import { ALT, TONGUES, nameOf } from './alttext.mjs';

export const ALTFILE = Object.freeze({ js: `${ALT.path}/file.js`, max: 80 * 1024 * 1024 });

// a table: each cell with its value and where it begins and ends in the text, so that one cell can be changed without touching the others
export function csvOf(text) {
  var n = { ',': 0, ';': 0, '\t': 0 }, q = false, start = text.charCodeAt(0) === 0xfeff ? 1 : 0, i = start, c, sep, rows = [], row = [], a, v, j, len = text.length;
  for (; i < len; i++) { c = text[i]; if (c === '"') q = !q; else if (!q) { if (c === '\n' || c === '\r') break; if (n[c] !== undefined) n[c]++; } }
  sep = n['\t'] > n[','] && n['\t'] > n[';'] ? '\t' : n[';'] > n[','] ? ';' : ','; i = start;
  while (i <= len) {
    a = i; v = '';
    if (text[i] === '"') { i++; for (;;) { j = text.indexOf('"', i); if (j < 0) { v += text.slice(i); i = len; break; } v += text.slice(i, j); i = j + 1; if (text[i] === '"') { v += '"'; i++; } else break; } }
    j = i; while (i < len && text[i] !== sep && text[i] !== '\n' && text[i] !== '\r') i++; v += text.slice(j, i); row.push({ v: v, a: a, z: i });
    if (i < len && text[i] === sep) { i++; continue; }
    if (row.length > 1 || row[0].v !== '') rows.push(row); row = []; if (i >= len) break; i += text[i] === '\r' && text[i + 1] === '\n' ? 2 : 1; if (i >= len) break;
  }
  return { sep: sep, rows: rows };
}
// which column holds the address of the picture, its text, the name of the product and what holds the rows of one product together; -1 when there is none. Named as the shop systems name them, else by what stands in it
export function columnsIn(rows) {
  var head = (rows[0] || []).map(function (c) { return c.v.trim().toLowerCase(); }), find = function (l) { for (var i = 0; i < l.length; i++) if (head.indexOf(l[i]) >= 0) return head.indexOf(l[i]); return -1; }, pic, best = 0, n = [], i, k;
  pic = find(['product image url', 'image src', 'cover_media_url', 'cover.media.url', 'internal image url (export)', 'image url', 'image_url', 'image link', 'image_link', 'bild-url', 'bild url', 'bildadresse', 'picture', 'image', 'bild']);
  for (i = 1; i < rows.length && i < 400; i++) for (k = 0; k < rows[i].length; k++) if (/^https?:\/\/[^\s"<>]+\.(?:jpe?g|png|webp|gif|avif)(?:\?\S*)?$/i.test(rows[i][k].v.trim())) n[k] = (n[k] || 0) + 1;
  if (pic < 0 || !n[pic]) { pic = -1; n.forEach(function (x, at) { if (x > best) { best = x; pic = at; } }); }
  return { pic: pic, alt: find(['image alt text', 'image alt', 'alt text', 'alt-text', 'alt_text', 'image_alt', 'image alt tag', 'cover_media_alt', 'cover.media.alt', 'image description', 'base_image_label', 'image_label', 'alternativtext', 'alternativtexte', 'bildbeschreibung', 'bildtext', 'alt']), title: find(['title', 'name', 'product name', 'product_name', 'titel', 'bezeichnung', 'produktname', 'artikelname', 'artikelbezeichnung']), one: find(['url handle', 'handle', 'slug', 'parent_id', 'product id', 'id']), id: find(['id', 'product id']) };
}
// the pictures of the file: how many, how many have a text, and those that have none, each address once, with the name of its product (it stands in the first row of a product only)
export function picturesOf(rows, col) {
  var names = {}, last = '', out = { all: 0, silent: 0, many: 0, list: [] }, seen = {}, i, r, v, t, k, at = function (c) { return c >= 0 && r[c] ? r[c].v.trim() : ''; };
  for (i = 1; i < rows.length; i++) { r = rows[i]; if (at(col.title)) [col.one, col.id].forEach(function (c) { if (at(c) && !names['_' + at(c)]) names['_' + at(c)] = at(col.title); }); }
  for (i = 1; i < rows.length; i++) {
    r = rows[i]; t = at(col.title) || (col.one >= 0 ? names['_' + at(col.one)] || '' : last); if (at(col.title)) last = at(col.title); v = at(col.pic); if (!v) continue; if (!/^https?:\/\/\S+$/i.test(v) || /,https?:/i.test(v)) { if (/https?:\/\//i.test(v)) out.many++; continue; }
    out.all++; if (at(col.alt)) continue; out.silent++; k = '_' + v; if (seen[k]) continue; seen[k] = 1; out.list.push({ id: String(i), url: v, near: t.slice(0, 200), one: at(col.one) });
  }
  return out;
}
// the file with the texts in it: say(address) gives a text, '' for a decoration, or nothing. Only an empty cell is filled; where the file has no column for the text, one is added at the end
export function fillIn(text, csv, col, say) {
  var out = [], from = 0, filled = 0, left = 0, i, r, c, u, t, end, sep = csv.sep, cell = function (s) { s = String(s).replace(/[\r\n\t]+/g, ' ').replace(/^[\s=+\-@]+/, ''); return s.indexOf('"') >= 0 || s.indexOf(sep) >= 0 || (col.alt >= 0 && text[csv.rows[0][col.alt].a] === '"') ? '"' + s.replace(/"/g, '""') + '"' : s; }, put = function (a, z, s) { out.push(text.slice(from, a), s); from = z; };
  for (i = 0; i < csv.rows.length; i++) {
    r = csv.rows[i]; end = r[r.length - 1].z; if (!i) { if (col.alt < 0) put(end, end, sep + 'Image alt text'); continue; }
    c = col.alt >= 0 ? r[col.alt] : null; u = r[col.pic] ? r[col.pic].v.trim() : ''; t = u && /^https?:\/\/\S+$/i.test(u) && !(c && c.v.trim()) ? say(u) : null; if (t) filled++; else if (u && t === undefined) left++;
    if (col.alt < 0) put(end, end, sep + (t ? cell(t) : '')); else if (t) { if (c) put(c.a, c.z, cell(t)); else put(end, end, new Array(col.alt - r.length + 2).join(sep) + cell(t)); }
  }
  out.push(text.slice(from)); return { text: out.join(''), filled: filled, left: left };
}
// Excel writes its tables in the old signs of Windows, or in two bytes for each sign; whoever takes those for UTF-8 loses every umlaut. The file goes back in the signs it came in
export function wordsOf(bytes) { var b = new Uint8Array(bytes); if (b[0] === 0xff && b[1] === 0xfe) return { text: new TextDecoder('utf-16le', { ignoreBOM: true }).decode(b), as: 'utf-16le' }; try { return { text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b), as: 'utf-8' }; } catch (e) { return { text: new TextDecoder('windows-1252').decode(b), as: 'windows-1252' }; } }
export function bytesOf(text, as) {
  var out, i, n, k, at = {}, old; if (as === 'utf-16le') { out = new Uint8Array(text.length * 2); for (i = 0; i < text.length; i++) { n = text.charCodeAt(i); out[2 * i] = n & 255; out[2 * i + 1] = n >> 8; } return out; }
  if (as === 'windows-1252') { old = new TextDecoder('windows-1252'); for (k = 128; k < 256; k++) at[old.decode(new Uint8Array([k]))] = k; out = new Uint8Array(text.length); for (i = 0; i < text.length; i++) { n = text.charCodeAt(i); k = n < 128 ? n : at[text[i]]; if (k === undefined) return new TextEncoder().encode('\ufeff' + text); out[i] = k; } return out; }
  return new TextEncoder().encode(text);
}

const W = {
  de: { read: 'Die Datei wird gelesen.', none: 'In dieser Datei steht keine Spalte mit den Adressen von Bildern. Exportieren Sie Ihre Produkte als CSV, dann passt es.', big: 'Diese Datei ist größer als 80 MB. Teilen Sie sie bitte.', n: '{a} Bilder stehen in der Datei, {b} davon ohne Text.', well: 'Jedes Bild in dieser Datei hat schon einen Text. Gut gemacht.', many: 'In {n} Zeilen stehen mehrere Bilder in einer Zelle, die lassen wir aus.', go: 'Drei Texte gratis schreiben lassen', send: '{a} von {b} Bildern sind angemeldet.', wait: 'Einen Moment, es geht gleich weiter.', no: 'Das hat nicht geklappt:', site: 'Bitte die Adresse Ihres Shops eintragen.', fetch: 'Die Texte werden geholt.', done: '{a} Texte sind eingesetzt.', left: '{n} Bilder sind noch ohne Text.', zero: 'Zu den Bildern dieser Datei gibt es hier noch keinen Text.', load: 'Datei mit den Texten laden', end: '-mit-bildtexten' },
  en: { read: 'The file is being read.', none: 'No column of this file holds the addresses of pictures. Export your products as CSV, then it fits.', big: 'This file is larger than 80 MB. Please split it.', n: '{a} pictures stand in the file, {b} of them without a text.', well: 'Every picture in this file has a text already. Well done.', many: 'In {n} rows several pictures stand in one cell, those are left out.', go: 'Have three texts written for nothing', send: '{a} of {b} pictures are handed in.', wait: 'One moment, it goes on at once.', no: 'That did not work:', site: 'Please enter the address of your shop.', fetch: 'The texts are being fetched.', done: '{a} texts are filled in.', left: '{n} pictures are still without a text.', zero: 'There is no text here yet for the pictures of this file.', load: 'Download the file with the texts', end: '-with-alt-texts' },
};
export const FILE_WORDS = W;
export function altFileScript(base) {
  const D = JSON.stringify({ b: String(base).replace(/\/+$/, ''), p: ALT.path, k: ALT.named, m: ALTFILE.max, w: W }).replace(/</g, '\\u003c');
  return `/* Mare Liberum, ${base}${ALT.path}: a product file is read here, in your browser, and stays here. */
(function(){"use strict";var D=${D};
${String(nameOf)}
${String(csvOf)}
${String(columnsIn)}
${String(picturesOf)}
${String(fillIn)}
${String(wordsOf)}
${String(bytesOf)}
function put(s,o){return s.replace(/\\{(\\w)\\}/g,function(_,k){return typeof o[k]==="number"?o[k].toLocaleString(o.l):o[k]})}
function open1(input,say,W){var f=input.files&&input.files[0];if(!f)return Promise.resolve(null);if(f.size>D.m){say(W.big);return Promise.resolve(null)}say(W.read);return f.arrayBuffer().then(function(b){var t=wordsOf(b),c=csvOf(t.text),k=columnsIn(c.rows);if(k.pic<0||c.rows.length<2){say(W.none);return null}return{name:f.name,text:t.text,as:t.as,csv:c,col:k}})}
function ask(url,body){return fetch(url,body?{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(body)}:{headers:{accept:"application/json"}}).then(function(r){if(r.status===429&&Number(r.headers.get("retry-after"))<90)return new Promise(function(ok){setTimeout(ok,1000*(Number(r.headers.get("retry-after"))||5))}).then(function(){return ask(url,body)});return r.json().catch(function(){return null}).then(function(j){if(!r.ok)throw new Error(j&&j.error&&j.error.message||"HTTP "+r.status);return j})})}
var a=document.getElementById("alt-file");if(a){var W=D.w[a.dataset.lang]||D.w.en,L=a.dataset.lang,note=a.querySelector("[role=status]"),go=a.querySelector("button"),pick=a.querySelector("input[type=file]"),got=null,say=function(s){note.textContent=s};a.hidden=false;go.hidden=true;
pick.onchange=function(){go.hidden=true;got=null;open1(pick,say,W).then(function(x){if(!x)return;var p=picturesOf(x.csv.rows,x.col);x.pics=p;say(p.silent?put(W.n,{a:p.all,b:p.silent,l:L})+(p.many?" "+put(W.many,{n:p.many,l:L}):""):p.all?W.well:W.none);if(p.list.length){got=x;go.textContent=W.go;go.hidden=false}}).catch(function(e){say(W.no+" "+e.message)})};
a.onsubmit=function(e){e.preventDefault();var site=a.elements.site.value.trim();if(!got)return;if(!site){say(W.site);a.elements.site.focus();return}var l=got.pics.list,base;try{base=new URL(/^https?:/i.test(site)?site:"https://"+site).origin}catch(x){say(W.site);return}go.disabled=true;say(W.wait);
var shop=got.col.one>=0&&/handle/i.test(got.csv.rows[0][got.col.one].v),named=l.map(function(x){return{id:x.id,url:x.url,near:x.near,page:shop&&x.one?base+"/products/"+encodeURIComponent(x.one):undefined,old:true}}),at=0;
function next(j){at+=D.k;var y=j.yours,id=j.job,t=/[?&]t=([\\w-]+)/.exec(y)[1];return function more(){if(at>=named.length){location.href=D.p+"/"+id+"?t="+t+"&new=1&lang="+L;return null}say(put(W.send,{a:at,b:named.length,l:L}));return ask(D.p+"/"+id,{t:t,pictures:named.slice(at,at+D.k)}).then(function(){at+=D.k;return more()})}()}
ask(D.p,{site:base+"/",lang:a.elements.lang.value,from:"file",pictures:named.slice(0,D.k)}).then(next).catch(function(e){go.disabled=false;say(W.no+" "+e.message)})}}
var f=document.getElementById("alt-fill");if(f){(function(){var W=D.w[f.dataset.lang]||D.w.en,L=f.dataset.lang,note=f.querySelector("[role=status]"),pick=f.querySelector("input[type=file]"),load=f.querySelector("a[data-out]"),say=function(s){note.textContent=s};f.hidden=false;
function shopKey(u){var m=/\\/(?:cdn\\/shop|s\\/files(?:\\/\\d+)+)\\/([^?#]+)/.exec(u);return m?"shopify/"+m[1].replace(/_(?:\\d{1,4}x\\d{0,4}|x\\d{1,4})(?=\\.\\w{3,4}$)/,""):null}
pick.onchange=function(){load.hidden=true;open1(pick,say,W).then(function(x){if(!x)return;say(W.fetch);var by={},at=0;function more(){return ask(f.dataset.list+"&from="+at+"&most=200").then(function(j){j.pictures.forEach(function(p){if(p.alt===null)return;by["_"+nameOf(p.picture)]=p.alt;var s=shopKey(p.picture);if(s)by[s]=p.alt});at+=200;return at<j.in_all?more():null})}
return more().then(function(){var r=fillIn(x.text,x.csv,x.col,function(u){var n="_"+nameOf(u),s=shopKey(u);return n in by?by[n]:s?by[s]:undefined});if(!r.filled){say(W.zero);return}say(put(W.done,{a:r.filled,l:L})+(r.left?" "+put(W.left,{n:r.left,l:L}):""));if(load.href)URL.revokeObjectURL(load.href);load.href=URL.createObjectURL(new Blob([bytesOf(r.text,x.as)],{type:"text/csv"}));load.download=x.name.replace(/(\\.\\w{2,4})?$/,function(e){return W.end+(e||".csv")});load.textContent=W.load;load.hidden=false})}).catch(function(e){say(W.no+" "+e.message)})}})()}
})();
`;
}
// the languages for a list to choose from, each in the language of the page
export const tongueList = (lang) => { const n = new Intl.DisplayNames([lang], { type: 'language' }); return Object.keys(TONGUES).map((k) => [k, n.of(k)]).sort((a, b) => a[1].localeCompare(b[1], lang)); };
