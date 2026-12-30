// Mare Liberum · one measure in another (since 3.283): "how many ounces in a pound", "convert 5 miles to km", "350 F in C", "how many wei in an ether", "wie viele Esslöffel sind eine Tasse". It is
// what people ask a voice in the kitchen and what an agent asks between two lines of code; until 3.282 the brain searched the encyclopedia for it and found a hamburger. Nothing is looked up:
// the factors are the definitions themselves, and the page that keeps them is named.
//   measureAsk(question)  → { n, from, to, de } or null: two measures of one kind have to be named, and nothing else that matters may be left over
//   measureSay(ask)       → { value, unit, text, name, url }
// A leaf; pure.
const NIST = ['the definitions of the units (NIST, Guide for the Use of the SI, Appendix B)', 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors'], BIN = ['the prefixes for bytes (NIST, after IEC 80000-13)', 'https://physics.nist.gov/cuu/Units/binary.html'], ETH = ['the units of ether (ethereum.org)', 'https://ethereum.org/developers/docs/intro-to-ether'], SOL = ['the terms of Solana (solana.com)', 'https://solana.com/docs/references/terminology'], BTC = ['the units of bitcoin (Bitcoin Wiki)', 'https://en.bitcoin.it/wiki/Units'];
// kind | id | how many of the first one of its kind it is | one, many | German one, many | other words for it
const LIST = `
len|mm|0.001|millimetre,millimetres|Millimeter,Millimeter|mm,millimeter,millimeters,millimetre,millimetres
len|cm|0.01|centimetre,centimetres|Zentimeter,Zentimeter|cm,centimeter,centimeters,centimetre,centimetres,zentimeter,zentimetern
len|m|1|metre,metres|Meter,Meter|m,meter,meters,metre,metres,metern
len|km|1000|kilometre,kilometres|Kilometer,Kilometer|km,kilometer,kilometers,kilometre,kilometres,kilometern,kms
len|in|0.0254|inch,inches|Zoll,Zoll|inch,inches,zoll,in.
len|ft|0.3048|foot,feet|Fuß,Fuß|ft,foot,feet,fuß,fuss
len|yd|0.9144|yard,yards|Yard,Yards|yd,yard,yards
len|mi|1609.344|mile,miles|Meile,Meilen|mi,mile,miles,meile,meilen
len|nmi|1852|nautical mile,nautical miles|Seemeile,Seemeilen|nmi,nautical mile,nautical miles,seemeile,seemeilen
len|ly|9460730472580800|light-year,light-years|Lichtjahr,Lichtjahre|light year,light years,light-year,light-years,lichtjahr,lichtjahre
mass|mg|0.000001|milligram,milligrams|Milligramm,Milligramm|mg,milligram,milligrams,milligramm
mass|g|0.001|gram,grams|Gramm,Gramm|g,gram,grams,gramme,grammes,gramm
mass|kg|1|kilogram,kilograms|Kilogramm,Kilogramm|kg,kilo,kilos,kilogram,kilograms,kilogramm,kgs
mass|t|1000|metric ton,metric tons|Tonne,Tonnen|tonne,tonnes,metric ton,metric tons,tonnen
mass|oz|0.028349523125|ounce,ounces|Unze,Unzen|oz,ounce,ounces,unze,unzen
mass|lb|0.45359237|pound,pounds|Pfund (0,45359237 kg),Pfund (je 0,45359237 kg)|lb,lbs,pound,pounds
mass|st|6.35029318|stone,stone|Stone,Stone|stone,stones
mass|ton|907.18474|US ton,US tons|US-Tonne,US-Tonnen|ton,tons,us ton,us tons,short ton,short tons
mass|ozt|0.0311034768|troy ounce,troy ounces|Feinunze,Feinunzen|troy ounce,troy ounces,troy oz,feinunze,feinunzen
mass|ct|0.0002|carat,carats|Karat,Karat|carat,carats
vol|ml|0.001|millilitre,millilitres|Milliliter,Milliliter|ml,milliliter,milliliters,millilitre,millilitres
vol|cl|0.01|centilitre,centilitres|Zentiliter,Zentiliter|cl,centiliter,centiliters,centilitre,centilitres,zentiliter
vol|dl|0.1|decilitre,decilitres|Deziliter,Deziliter|dl,deciliter,deciliters,decilitre,decilitres,deziliter
vol|l|1|litre,litres|Liter,Liter|l,liter,liters,litre,litres,litern
vol|cup|0.2365882365|US cup,US cups|US-Tasse,US-Tassen|cup,cups,us cup,us cups,tasse,tassen
vol|tbsp|0.01478676478125|US tablespoon,US tablespoons|US-Esslöffel,US-Esslöffel|tbsp,tbsps,tbs,tablespoon,tablespoons,esslöffel,el
vol|tsp|0.00492892159375|US teaspoon,US teaspoons|US-Teelöffel,US-Teelöffel|tsp,tsps,teaspoon,teaspoons,teelöffel,tl
vol|floz|0.0295735295625|US fluid ounce,US fluid ounces|US-Flüssigunze,US-Flüssigunzen|fl oz,fluid ounce,fluid ounces,floz,fl. oz,fl. oz.
vol|pt|0.473176473|US pint,US pints|US-Pint,US-Pints|pt,pint,pints,us pint,us pints
vol|qt|0.946352946|US quart,US quarts|US-Quart,US-Quarts|qt,quart,quarts
vol|gal|3.785411784|US gallon,US gallons|US-Gallone,US-Gallonen|gal,gallon,gallons,us gallon,us gallons,gallone,gallonen
vol|ukgal|4.54609|imperial gallon,imperial gallons|britische Gallone,britische Gallonen|imperial gallon,imperial gallons,uk gallon,uk gallons
vol|ukpt|0.56826125|imperial pint,imperial pints|britisches Pint,britische Pints|imperial pint,imperial pints,uk pint,uk pints
vol|bbl|158.987294928|barrel of oil,barrels of oil|Barrel Öl,Barrel Öl|barrel of oil,barrels of oil,oil barrel,oil barrels,barrel,barrels
vol|m3|1000|cubic metre,cubic metres|Kubikmeter,Kubikmeter|m3,m³,cubic meter,cubic meters,cubic metre,cubic metres,kubikmeter
vol|ft3|28.316846592|cubic foot,cubic feet|Kubikfuß,Kubikfuß|ft3,ft³,cubic foot,cubic feet,cu ft
vol|in3|0.016387064|cubic inch,cubic inches|Kubikzoll,Kubikzoll|in3,in³,cubic inch,cubic inches
area|m2|1|square metre,square metres|Quadratmeter,Quadratmeter|m2,m²,sqm,square meter,square meters,square metre,square metres,quadratmeter,qm
area|km2|1000000|square kilometre,square kilometres|Quadratkilometer,Quadratkilometer|km2,km²,square kilometer,square kilometers,square kilometre,square kilometres,quadratkilometer
area|ha|10000|hectare,hectares|Hektar,Hektar|ha,hectare,hectares,hektar
area|ac|4046.8564224|acre,acres|Acre,Acres|acre,acres
area|ft2|0.09290304|square foot,square feet|Quadratfuß,Quadratfuß|ft2,ft²,sq ft,sqft,square foot,square feet
area|in2|0.00064516|square inch,square inches|Quadratzoll,Quadratzoll|in2,in²,sq in,square inch,square inches
area|mi2|2589988.110336|square mile,square miles|Quadratmeile,Quadratmeilen|mi2,mi²,sq mi,square mile,square miles
speed|kmh|0.2777777777777778|km/h,km/h|km/h,km/h|km/h,kmh,kph,kilometers per hour,kilometres per hour,stundenkilometer
speed|mph|0.44704|mph,mph|Meilen pro Stunde,Meilen pro Stunde|mph,miles per hour,mi/h
speed|ms|1|metre per second,metres per second|Meter pro Sekunde,Meter pro Sekunde|m/s,meters per second,metres per second,meter pro sekunde
speed|kn|0.5144444444444445|knot,knots|Knoten,Knoten|knot,knots,knoten
time|msec|0.001|millisecond,milliseconds|Millisekunde,Millisekunden|millisecond,milliseconds,millisekunde,millisekunden,msec
time|s|1|second,seconds|Sekunde,Sekunden|second,seconds,sekunde,sekunden,sec,secs
time|min|60|minute,minutes|Minute,Minuten|minute,minutes,minuten,mins
time|h|3600|hour,hours|Stunde,Stunden|hour,hours,stunde,stunden,hrs
time|d|86400|day,days|Tag,Tage|day,days,tag,tage,tagen
time|w|604800|week,weeks|Woche,Wochen|week,weeks,woche,wochen
time|y|31536000|year of 365 days,years of 365 days|Jahr mit 365 Tagen,Jahre mit 365 Tagen|year,years,jahr,jahre,jahren
data|bit|0.125|bit,bits|Bit,Bit|bit,bits
data|B|1|byte,bytes|Byte,Byte|byte,bytes
data|kB|1000|kB,kB|kB,kB|kb,kilobyte,kilobytes
data|MB|1000000|MB,MB|MB,MB|mb,megabyte,megabytes
data|GB|1000000000|GB,GB|GB,GB|gb,gigabyte,gigabytes
data|TB|1000000000000|TB,TB|TB,TB|tb,terabyte,terabytes
data|PB|1000000000000000|PB,PB|PB,PB|pb,petabyte,petabytes
data|KiB|1024|KiB,KiB|KiB,KiB|kib,kibibyte,kibibytes
data|MiB|1048576|MiB,MiB|MiB,MiB|mib,mebibyte,mebibytes
data|GiB|1073741824|GiB,GiB|GiB,GiB|gib,gibibyte,gibibytes
data|TiB|1099511627776|TiB,TiB|TiB,TiB|tib,tebibyte,tebibytes
energy|J|1|joule,joules|Joule,Joule|joule,joules
energy|kJ|1000|kJ,kJ|kJ,kJ|kj,kilojoule,kilojoules
energy|kcal|4184|kcal,kcal|kcal,kcal|kcal,kilocalorie,kilocalories,kilokalorien,calorie,calories,kalorie,kalorien
energy|Wh|3600|watt-hour,watt-hours|Wattstunde,Wattstunden|wh,watt hour,watt hours,watt-hour,watt-hours,wattstunde,wattstunden
energy|kWh|3600000|kWh,kWh|kWh,kWh|kwh,kilowatt hour,kilowatt hours,kilowatt-hour,kilowatt-hours,kilowattstunde,kilowattstunden
energy|BTU|1055.05585262|BTU,BTU|BTU,BTU|btu,btus
power|W|1|watt,watts|Watt,Watt|watt,watts
power|kW|1000|kW,kW|kW,kW|kw,kilowatt,kilowatts
power|hp|745.6998715822702|mechanical horsepower,mechanical horsepower|hp (mechanisch),hp (mechanisch)|hp,horsepower,bhp
power|PS|735.49875|metric horsepower (PS),metric horsepower (PS)|PS,PS|ps,pferdestärke,pferdestärken,metric horsepower
press|Pa|1|pascal,pascals|Pascal,Pascal|pa,pascal,pascals
press|hPa|100|hPa,hPa|hPa,hPa|hpa,mbar,millibar,millibars,hektopascal
press|kPa|1000|kPa,kPa|kPa,kPa|kpa,kilopascal,kilopascals
press|bar|100000|bar,bar|Bar,Bar|bar,bars
press|psi|6894.757293168|psi,psi|psi,psi|psi
press|atm|101325|atmosphere,atmospheres|Atmosphäre,Atmosphären|atm,atmosphere,atmospheres,atmosphäre,atmosphären
press|mmHg|133.322387415|mmHg,mmHg|mmHg,mmHg|mmhg,torr
angle|deg|1|degree,degrees|Grad,Grad|degree,degrees
angle|rad|57.29577951308232|radian,radians|Radiant,Radiant|rad,radian,radians
eth|wei|1|wei,wei|Wei,Wei|wei
eth|gwei|1000000000|gwei,gwei|Gwei,Gwei|gwei
eth|ether|1000000000000000000|ether,ether|Ether,Ether|eth,ether,ethers
sol|lamport|1|lamport,lamports|Lamport,Lamports|lamport,lamports
sol|sol|1000000000|SOL,SOL|SOL,SOL|sol,solana
btc|sat|1|satoshi,satoshis|Satoshi,Satoshi|sat,sats,satoshi,satoshis
btc|btc|100000000|BTC,BTC|BTC,BTC|btc,bitcoin,bitcoins
`.trim().split('\n').map((l) => { const [kind, id, f, en, de, say] = l.split('|'); return { kind, id, f: Number(f), en: en.split(','), de: de.split(','), say: say.split(',') }; });
const TEMP = { C: ['°C', 'c,°c,celsius,degrees celsius,degree celsius,degrees c,grad celsius,grad'], F: ['°F', 'f,°f,fahrenheit,degrees fahrenheit,degree fahrenheit,degrees f,grad fahrenheit'], K: ['K', 'kelvin'] };
const WORDS = [...LIST.flatMap((u) => u.say.map((w) => [w, u])), ...Object.entries(TEMP).flatMap(([id, [, say]]) => say.split(',').map((w) => [w, { kind: 'temp', id }]))].sort((a, b) => b[0].length - a[0].length);
const FILL = new Set('a an one the of in to into is are there how many much do does make makes equal equals equivalent convert converted conversion converter from what whats per be it each exactly about ein eine einen einem einer eines der die das sind ist hat haben wie viel viele in zu nach umrechnen umgerechnet rechne um entsprechen entspricht gleich pro please bitte and or i me tell us value as get result calculate number half metric imperial american'.split(' '));
const DE = /(?:^| )(?:wie|viele?|sind|hat|haben|umrechnen|umgerechnet|rechne|eine[mnrs]?|entspr\p{L}+|esslöffel|teelöffel|tassen?|zoll|meilen?|grad|unzen?|stunden?|sekunden?|minuten|tage?n?|jahre?n?|wochen?)(?= |$)/iu;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function measureAsk(question) {
  const q0 = String(question ?? '').replace(/[’]/g, "'").replace(/["“”?!]/g, ' ').replace(/\s+/g, ' ').trim(); if (q0.length < 6 || q0.length > 90 || /[a-z]{3,}\.[a-z]{2,}/i.test(q0)) return null;
  const tall = /^(?:(?:what is|how tall is|convert|wie (?:groß|viel) (?:ist|sind)) )?(\d)\s?(?:'|ft|feet|foot|fuß)\s?(\d{1,2}(?:\.\d)?)\s?(?:"|''|in|inch|inches|zoll)? (?:in|to|into) (cm|centimeters?|centimetres?|zentimeter|m|meters?|metres?)$/i.exec(String(question ?? '').replace(/[’]/g, "'").replace(/[?!“”]/g, ' ').replace(/\s+/g, ' ').trim()); if (tall && Number(tall[2]) < 12) return { n: Number(tall[1]) * 12 + Number(tall[2]), from: LIST.find((u) => u.id === 'in'), to: LIST.find((u) => u.id === (/^c|^z/i.test(tall[3]) ? 'cm' : 'm')), said: `${tall[1]} feet ${tall[2]} inches`, de: /fuß|zoll|wie/i.test(q0) };
  let s = ` ${q0.toLowerCase().replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/([\d½¼¾])\s?(?=[a-z°²³])/gu, '$1 ').replace(/=/g, ' = ').replace(/\s+/g, ' ')} `; const de = DE.test(q0.toLowerCase()), hit = [];
  for (const [w, u] of WORDS) { if (hit.length > 2) break; const rx = new RegExp(`(?<= )${esc(w)}(?= |,)`, 'gu'); let m; while ((m = rx.exec(s)) && hit.length < 3) { if (w === 'in.' || (w === 'm' && !/\d $/.test(s.slice(0, m.index)) && !/ (?:in|to|into|nach) $/.test(s.slice(0, m.index)))) { if (w === 'in.') continue; break; } hit.push({ u, i: m.index, w }); s = `${s.slice(0, m.index)}${'\u0001'.repeat(w.length)}${s.slice(m.index + w.length)}`; } }
  if (hit.length !== 2) return null; hit.sort((a, b) => a.i - b.i); const num = /(?<![\w.])(\d+\/\d+|-?\d+(?:\.\d+)?(?:e-?\d+)?|½|¼|¾)(?![\w./])/u.exec(s), many = [...s.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/gu)].length; if (many > (/\d+\/\d+/.test(s) ? 2 : 1)) return null;
  const left = s.replace(/\u0001+/g, ' ').replace(num?.[0] || '\u0000', ' ').replace(/[=,.:]/g, ' ').split(/\s+/).filter((w) => w && !FILL.has(w)); if (left.length) return null;
  const val = (x) => (x === '½' ? 0.5 : x === '¼' ? 0.25 : x === '¾' ? 0.75 : /\//.test(x) ? Number(x.split('/')[0]) / Number(x.split('/')[1]) : Number(x)); let n = num ? val(num[0]) : / half (?:a|an) /.test(s) ? 0.5 : 1, [a, b] = hit;
  // which one is turned into which: the one with the number, or the one behind "in a"; "how many ounces in a pound" asks for ounces
  const asked = /^ (?:how many|how much|wie ?viele?|what number of) /.test(s), numAt = num ? s.indexOf(num[0]) : -1; let from = a, to = b; if (num) { const d = (h) => (h.i > numAt ? h.i - numAt : 1e6 + numAt - h.i); if (d(b) < d(a)) { from = b; to = a; } } else if (asked) { from = b; to = a; } else if (!/ (?:in|to|into|nach|zu|=) (?:an? |one |eine[mnrs]? )?\u0001/.test(s)) return null;
  let U = from.u, V = to.u; const swap = (x, y) => (x.id === 'oz' && y.kind === 'vol' ? LIST.find((z) => z.id === 'floz') : x); U = swap(U, V); V = swap(V, U); if (U.kind !== V.kind || U.id === V.id || !Number.isFinite(n) || Math.abs(n) > 1e15) return null; if (U.kind !== 'temp' && n < 0) return null; if (U.kind === 'temp' && !num) return null;
  return { n, from: U, to: V, de };
}
const nice = (v, de) => { const x = Math.abs(v); if (x >= 1e15 && x < 1e24 && Number.isInteger(v)) return BigInt(v).toLocaleString(de ? 'de-DE' : 'en-US'); const r = x !== 0 && (x >= 1e15 || x < 1e-6) ? null : Number(v.toPrecision(Number.isInteger(Number(v.toPrecision(15))) ? 15 : 7)); return r === null ? String(Number(v.toPrecision(7))) : r.toLocaleString(de ? 'de-DE' : 'en-US', { maximumSignificantDigits: 15, maximumFractionDigits: 12 }); };
export function measureSay(a) {
  if (!a) return null; const { n, from: U, to: V, de } = a;
  if (U.kind === 'temp') { const k = U.id === 'C' ? n + 273.15 : U.id === 'F' ? (n - 32) / 1.8 + 273.15 : n, v = Number((V.id === 'C' ? k - 273.15 : V.id === 'F' ? (k - 273.15) * 1.8 + 32 : k).toFixed(2)), s = (x, id) => `${nice(x, de)} ${TEMP[id][0]}`; return { value: v, unit: TEMP[V.id][0], text: `${s(n, U.id)} = ${s(v, V.id)}.`, name: NIST[0], url: NIST[1] }; }
  const v = (n * U.f) / V.f, val = Number(v.toPrecision(Number.isInteger(Number(v.toPrecision(15))) ? 15 : 12)), w = (u, x) => (de ? u.de : u.en)[Math.abs(x) === 1 ? 0 : 1], also = [];
  if (U.id === 'ton' || V.id === 'ton') { const t = U.id === 'ton' ? (n * 1000) / V.f : (n * U.f) / 1000; also.push(de ? `mit der metrischen Tonne sind es ${nice(t, de)}` : `with the metric ton it is ${nice(t, de)}`); }
  if (U.kind === 'data') { const D = { kB: 'KiB', MB: 'MiB', GB: 'GiB', TB: 'TiB' }, x = LIST.find((z) => z.id === (D[U.id] || U.id)), y = LIST.find((z) => z.id === (D[V.id] || V.id)); if (D[U.id] || D[V.id]) { const b = (n * x.f) / y.f; if (b !== v) also.push(de ? `wo mit 1.024 gerechnet wird (Speicher, Windows), sind es ${nice(b, de)}` : `where memory is counted in steps of 1,024 it is ${nice(b, de)}`); } }
  if (U.id === 'y' && n === 1) also.push(de ? `im Schaltjahr ${nice((366 * 86400) / V.f, de)}` : `in a leap year ${nice((366 * 86400) / V.f, de)}`);
  const src = { data: BIN, eth: ETH, sol: SOL, btc: BTC }[U.kind] || NIST; return { value: val, unit: w(V, v), text: `${a.said || `${nice(n, de)} ${w(U, n)}`} = ${nice(v, de)} ${w(V, v)}${also.length ? ` (${also.join('; ')})` : ''}.`, name: src[0], url: src[1] };
}
