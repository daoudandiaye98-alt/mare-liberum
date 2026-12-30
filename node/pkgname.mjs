// Mare Liberum · does a question mean a package, and which one (since 29 December 2026).
// npm holds a package under nearly every word there is. So a door that takes the first word behind "latest version of" for a package has an answer to everything:
// "latest version of minecraft" came back as 0.0.2, "of visual studio code" as 0.0.1, "of the nuget package Newtonsoft.Json" as 2.0.2 (it is 13.0.4), "of react native" as the
// number of react, and each of them was called verified, because the address was open and a number stood in it. Of 56 plain questions 23 had a wrong number.
// A name is a package of npm or PyPI only where nothing else can be meant:
//   the question says so (the registry, the language, the word package), or the name is written as only packages are (left-pad, @types/node),
//   or it is one of the names people mean by it (config/known/names.json: the most used ones, read through by hand)
//   and no other registry stands in the question, and the name does not go on behind the word that was taken ("react native", "visual studio code")
// What fails this is no package here: the question goes its other ways, and nobody is told a number that belongs to somebody else's package.
import { readFileSync } from 'node:fs';

let NAMES = null;
const names = () => { if (!NAMES) { const by = new Map(); try { const l = JSON.parse(readFileSync(new URL('../config/known/names.json', import.meta.url), 'utf8')); for (const id of ['npm', 'pypi']) for (const n of l[id] || []) by.set(n.toLowerCase(), by.has(n.toLowerCase()) ? 'both' : id); } catch { /* without the list nobody is guessed */ } NAMES = by; } return NAMES; };
// 'npm', 'pypi', 'both' or null
export const bookName = (n) => names().get(String(n || '').toLowerCase()) || null;
// the names npm and PyPI both keep: without a word on the registry they stay a question
export const keepersOf = (n) => { const id = bookName(n); return id === 'both' ? ['npm', 'pypi'] : id ? [id] : []; };
let BOTH = null; export const inBoth = () => (BOTH ||= new Set([...names()].filter(([, id]) => id === 'both').map(([n]) => n)));

// names people write in two words or shortened, and the package they mean
export const MEANT = Object.freeze({ 'react native': 'react-native', 'tailwind css': 'tailwindcss', tailwind: 'tailwindcss', 'react router': 'react-router', 'vue router': 'vue-router', 'react query': '@tanstack/react-query', 'tanstack query': '@tanstack/react-query', 'styled components': 'styled-components', 'material ui': '@mui/material', mui: '@mui/material', 'socket io': 'socket.io', 'socket.io': 'socket.io', 'chart js': 'chart.js', nestjs: '@nestjs/core', 'nest js': '@nestjs/core', 'nest.js': '@nestjs/core', gatsby: 'gatsby', remix: '@remix-run/react', 'solid js': 'solid-js', 'solid.js': 'solid-js', solidjs: 'solid-js', 'alpine js': 'alpinejs', 'alpine.js': 'alpinejs', babel: '@babel/core', 'apollo client': '@apollo/client', 'claude code': '@anthropic-ai/claude-code', 'gemini cli': '@google/gemini-cli', 'codex cli': '@openai/codex', 'openai codex': '@openai/codex', 'vercel cli': 'vercel', 'next auth': 'next-auth', 'framer motion': 'framer-motion', 'ant design': 'antd' });
export const MEANT_PY = Object.freeze({ 'scikit learn': 'scikit-learn', sklearn: 'scikit-learn', 'beautiful soup': 'beautifulsoup4', beautifulsoup: 'beautifulsoup4', bs4: 'beautifulsoup4', pytorch: 'torch', 'hugging face transformers': 'transformers', 'huggingface transformers': 'transformers', opencv: 'opencv-python', 'open cv': 'opencv-python', crewai: 'crewai', vllm: 'vllm', 'llama index': 'llama-index', llamaindex: 'llama-index' });

const E = (s) => new RegExp(`(?<![\\p{L}\\p{N}._/@-])(?:${s})(?![\\p{L}\\p{N}_/-])`, 'iu');
// another place that keeps packages, or a kind of thing npm does not keep
export const ELSEWHERE = E('nuget(?:\\.org)?|\\.net packages?|maven(?: central)?|mvn|gradle|composer|packagist(?:\\.org)?|php packages?|hex(?:\\.pm)?|elixir|erlang|cocoapods?|pods?|carthage|swift packages?|homebrew|brew|formulae?|cask|helm|charts?|terraform|opentofu|vs ?code|visual studio|jetbrains|intellij|(?:chrome|firefox|browser|gnome|safari|edge|obsidian|figma|jenkins|grafana|wordpress|shopify|minecraft|gradle|maven|intellij|sketch|wp)[- ](?:extensions?|plug-?ins?|add-?ons?|apps?|themes?|mods?)|wordpress|crates?(?:\\.io)?|cargo|rust|gems?|rubygems(?:\\.org)?|ruby|go modules?|golang|pub(?:\\.dev)?|dart|flutter|cran|r packages?|r-pakete?s?|conda(?:-forge)?|anaconda|hackage|haskell|cabal|nixpkgs|apt|apt-get|debian packages?|ubuntu packages?|rpms?|aur|arch linux|chocolatey|choco|winget|scoop|snap|snapcraft|flatpak|flathub|docker(?: ?hub)?|images?|cpan|perl modules?|luarocks|opam|ansible|galaxy|puppet|steam|app ?store|play ?store|firmware|drivers?|kernel|games?|mods?|modpack|julia');
const PYTHON = E('python[23]?|pip3?|pypi(?:\\.org)?|py'), NPM = E('npm|npmjs(?:\\.com)?|yarn|pnpm|javascript|typescript|js|ts|node(?:\\.?js)?'), PACKAGE = E('packages?|librar(?:y|ies)|modules?|dependenc(?:y|ies)|sdk|framework|pakete?s?|bibliothek|modul|moduls'), REGISTRY = E('npm|npmjs(?:\\.com)?|pypi(?:\\.org)?|pip3?|python (?:packages?|library|module)|(?:javascript|typescript|node(?:\\.?js)?) (?:packages?|library|module)');
// what may stand behind or before a name without being a part of it
const LOOSE = new Set(('a an the of in on at for from to with by about is are was were be been do does did can could would should will has have had it its this that these those there here i me my we our you your they their one what whats what\'s which who when where how why tell show give get find look check up need want know right now today currently current actual just and or as vs not still please latest newest recent last stable new compared compare versus than before after until since works work working supports supported support compatible requires required needs without if but because so then whether version versions release releases released publish published publishing date dates day number info changelog notes out available via using use used install installed installing npm npmjs npmjs.com pypi pypi.org pip pip3 yarn pnpm node nodejs node.js js ts javascript typescript python python3 py package packages library libraries module modules dependency dependencies deps lib sdk framework peer tree '
  + 'der die das des dem den ein eine einen von vom zu zum zur im am auf für mit ist sind war wie was welche welcher welches wann wo gerade derzeit heute jetzt aktuell aktuelle aktuellen neueste neuesten letzte letzten version versionen paket pakete pakets bibliothek modul und oder bitte lautet mir').split(' '));
const word = (raw) => raw.toLowerCase().replace(/^[("'[]+|[)"'\]?!.,;:]+$/g, '');
// the words of a name that stand behind it, or before it, up to the first word that is none of it
function goesOn(part, back) {
  const l = part.trim().split(/\s+/).filter(Boolean), out = []; if (!l.length) return out; if (back) l.reverse();
  for (const raw of l) { if (back && /[?!.,;:)\]]$/.test(raw)) break; const w = word(raw); if (!w || LOOSE.has(w) || /^v?\d/.test(w) || /^[-–—|·/]+$/.test(w)) break; out.push(w); if (!back && /[?!.,;:)\]]$/.test(raw)) break; if (out.length === 4) break; }
  return back ? out.reverse() : out;
}
// written as only packages are: a scope, or parts joined by - and _ (a few things of the world are written like that as well)
const SHAPED = /^@[a-z0-9][\w.-]*\/[\w.-]+$|^[a-z0-9.]+(?:[-_][a-z0-9.]+)+$/i, WORLD = new Set(['f-droid', 'wi-fi', 'x-code', 'half-life', 'counter-strike', 'spider-man', 'x-plane', 'alma-linux', 'rocky-linux', 'arch-linux', 'k-lite', 'vs-code', 'git-bash', 'e-mail', 'gta-v', 'mac-os', 'i-os', 'one-ui', 'chat-gpt', 'gpt-5', 'gpt-4', 'gpt-4o', 'pop-os', 'open-suse', 'x-ray']);

// name: the word that was taken; at: where it stands in text ({ from, to }); → { name, registry: 'npm' | 'pypi' } or null
export function meantPackage(text, name, { from, to } = {}) {
  const s = String(text || ''), said = String(name || '').replace(/[.,;:!?]+$/, ''); if (!said) return null;
  const ends = /[.,;:!?]$/.test(String(name)) || /^[?!.,;:)\]]/.test(s.slice(to)), tail = ends ? [] : goesOn(s.slice(to), false), head = goesOn(s.slice(0, from), true), all = [...head, said.toLowerCase(), ...tail], whole = all.join(' ');
  const py = PYTHON.test(s), npm = NPM.test(s), reg = REGISTRY.test(s); if (ELSEWHERE.test(s) && !reg) return null;
  const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : null), known = own(MEANT_PY, whole) && !npm ? { name: MEANT_PY[whole], registry: 'pypi' } : own(MEANT, whole) && !py ? { name: MEANT[whole], registry: 'npm' } : null; if (known) return known;
  // a name of several words is one only where the list holds it joined
  const n = all.length === 1 ? said : [all.join('-'), all.join('')].find((x) => bookName(x)) || null; if (!n) return null;
  const book = bookName(n), registry = py && book !== 'npm' ? 'pypi' : py && !npm ? 'pypi' : book === 'pypi' && !npm ? 'pypi' : 'npm';
  return book || reg || py || npm || PACKAGE.test(s) || (SHAPED.test(n) && !WORLD.has(n.toLowerCase())) ? { name: n, registry } : null;
}
