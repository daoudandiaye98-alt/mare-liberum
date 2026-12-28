// Mare Liberum · a page that is sent in pieces (since 3.273)
// React sends the frame of a page first and whatever takes longer after it: each part in a hidden box at the end, and one line of script that puts it in its place (react.dev/reference/react-dom/server,
// "streaming"). Next.js does that on every page with a loading state. Who runs no scripts finds "Loading" where the text belongs and the text in a box that is marked as hidden, so a reader that leaves
// out what a person does not see hands over an empty page. On 28 December 2026 every task page of Taskmarket came back empty here: 614,990 bytes, and the task stood in <div hidden id="S:0">.
//   pieced(html) → the page as it stands once its own script has run: each part in its place, its box gone. A page that is sent whole comes back as the same string.
// Only what the page itself puts in place counts: a hidden box that no line of its script names stays hidden, because a browser would never show it either.
// A leaf: strings in, a string out. It runs beside the node with the rest of the reading (node/reader.mjs, digest).
const ANY = /<template id="[^"<>]{0,40}[BP]:[0-9a-f]+"><\/template>/, MOVE = /\$R([CRS])\("([^"\\<>]{1,60})","([^"\\<>]{1,60})"/g, BOX = /<div hidden(?:="")? id="([^"<>]{0,40}S:[0-9a-f]+)">/g;
export const PIECES = Object.freeze({ boxes: 2000, deep: 40 });

// where the box that opens at `at` (its inside) is closed; scripts and remarks inside it are stepped over
function closing(s, at) {
  const re = /<div\b|<\/div\s*>|<script\b[\s\S]*?<\/script\s*>|<!--[\s\S]*?-->/gi; re.lastIndex = at; let deep = 0, m;
  while ((m = re.exec(s))) { if (/^<div/i.test(m[0])) deep++; else if (/^<\/div/i.test(m[0])) { if (!deep) return m.index; deep--; } } return -1;
}
// where the stand-in for a part ends: its own end mark, past those of the parts inside it
function standInEnds(s, at) {
  const re = /<!--(\/?)[$&][?!~]?-->/g; re.lastIndex = at; let deep = 0, m;
  while ((m = re.exec(s))) { if (!m[1]) deep++; else if (!deep) return m.index; else deep--; } return -1;
}

export function pieced(html) {
  const s = String(html ?? ''); if (!ANY.test(s)) return s;
  const into = new Map(); // the place → the part that goes there, as the page's own script says it
  for (const [, how, a, b] of s.matchAll(MOVE)) { if (how === 'S') into.set(b, a); else into.set(a, b); } if (!into.size) return s;
  const named = new Set(into.values()), parts = new Map(), cuts = [];
  for (const m of s.matchAll(BOX)) { if (!named.has(m[1]) || parts.has(m[1]) || parts.size >= PIECES.boxes) continue; const from = m.index + m[0].length, to = closing(s, from); if (to < 0) continue; parts.set(m[1], s.slice(from, to)); cuts.push([m.index, s.indexOf('>', to) + 1]); }
  if (!parts.size) return s;
  let frame = '', at = 0; for (const [a, b] of cuts) { if (a < at) continue; frame += s.slice(at, a); at = b; } frame += s.slice(at);
  // every part stands once: the first place that asks for it gets it
  const put = (t, deep) => {
    let out = '', i = 0; const re = /<template id="([^"<>]{1,60})"><\/template>/g; let m;
    while ((m = re.exec(t))) {
      const part = parts.get(into.get(m[1])); if (part === undefined || deep > PIECES.deep) continue;
      const end = /B:[0-9a-f]+$/.test(m[1]) ? standInEnds(t, re.lastIndex) : re.lastIndex; if (end < 0) continue;
      parts.delete(into.get(m[1])); out += t.slice(i, m.index) + put(part, deep + 1); i = end; re.lastIndex = end;
    } return out + t.slice(i);
  };
  const whole = put(frame, 0);
  // a part whose place was not found stays in the page, where a reader finds it hidden as before
  return parts.size ? whole.replace(/<\/body>|$/, (x) => `${[...parts].map(([id, t]) => `<div hidden id="${id}">${t}</div>`).join('')}${x}`) : whole;
}
