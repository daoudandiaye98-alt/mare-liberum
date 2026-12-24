// Mare Liberum · the days that move (since 3.260). On 24 December 2026 an agent asked for "Fronleichnam 2027 date" and got nothing after two and a half seconds, though the day is a matter of
// arithmetic: most of these days hang on Easter, the others are "the fourth Thursday of November". They are reckoned here, for this year and the three after it, and held against the lists of
// date.nager.at in the proof. What stands behind a rule is said (the law where there is one), and what differs by country says for which.
//   easter    the first Sunday after the first full moon of spring as the Gregorian calendar reckons it (Meeus, Jones, Butcher); the Orthodox one by the Julian calendar, given in ours
const D = 864e5, utc = (y, m, d) => Date.UTC(y, m - 1, d), iso = (t) => new Date(t).toISOString().slice(0, 10), dow = (t) => new Date(t).getUTCDay();
export function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return utc(y, Math.floor(n / 31), (n % 31) + 1); }
// (right from 1900 to 2099: thirteen days between the calendars)
export function orthodoxEaster(y) { const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7, n = d + e + 114; return utc(y, Math.floor(n / 31), (n % 31) + 1) + 13 * D; }
// the n-th weekday w (0 Sunday) of a month; n below 0 counts from the end
export function nth(y, m, w, n) { if (n > 0) { const f = utc(y, m, 1); return f + (((w - dow(f) + 7) % 7) + 7 * (n - 1)) * D; } const l = Date.UTC(y, m, 0); return l - (((dow(l) - w + 7) % 7) + 7 * (-n - 1)) * D; }
const E = (n) => (y) => easter(y) + n * D, advent4 = (y) => { const c = utc(y, 12, 24); return c - dow(c) * D; };
// id → [reckoning, what is said beside it, names en, de, fr, es, the list and the name it can be checked at]
export const FEASTS = Object.freeze({
  'shrove-monday': [E(-48), '', 'shrove monday|rose monday|carnival monday', 'rosenmontag', 'lundi gras', 'lunes carnaval'],
  'shrove-tuesday': [E(-47), '', 'shrove tuesday|mardi gras|pancake day|fat tuesday', 'faschingsdienstag|fastnacht|fastnachtsdienstag|veilchendienstag', 'mardi gras', 'martes carnaval'],
  'ash-wednesday': [E(-46), 'the beginning of Lent', 'ash wednesday|lent start|start of lent|lent', 'aschermittwoch|beginn fastenzeit', 'mercredi des cendres', 'miércoles ceniza'],
  'mothering-sunday': [E(-21), 'the fourth Sunday of Lent, Mother’s Day in the United Kingdom and Ireland', "mothering sunday|mother's day uk|mothers day uk|uk mother's day|mother's day ireland", 'muttertag großbritannien|muttertag england', '', ''],
  'palm-sunday': [E(-7), '', 'palm sunday', 'palmsonntag', 'dimanche des rameaux|rameaux', 'domingo ramos'],
  'maundy-thursday': [E(-3), '', 'maundy thursday|holy thursday', 'gründonnerstag', 'jeudi saint', 'jueves santo'],
  'good-friday': [E(-2), '', 'good friday', 'karfreitag', 'vendredi saint', 'viernes santo', 'DE', 'Good Friday'],
  easter: [E(0), 'Easter Sunday; Easter Monday is the day after', 'easter|easter sunday|western easter|catholic easter', 'ostern|ostersonntag', 'pâques|dimanche de pâques', 'pascua|domingo pascua|domingo resurrección'],
  'easter-monday': [E(1), '', 'easter monday', 'ostermontag', 'lundi de pâques', 'lunes pascua', 'DE', 'Easter Monday'],
  'orthodox-easter': [orthodoxEaster, 'by the Julian reckoning, given in our calendar', 'orthodox easter|greek easter|greek orthodox easter|russian orthodox easter', 'orthodoxes ostern|griechische ostern|orthodoxe ostern', 'pâques orthodoxe', 'pascua ortodoxa'],
  ascension: [E(39), 'also Father’s Day in Germany', 'ascension|ascension day|ascension thursday', "christi himmelfahrt|himmelfahrt|vatertag|vatertag deutschland", 'ascension|jeudi de l ascension', 'ascensión', 'DE', 'Ascension Day'],
  pentecost: [E(49), 'Whit Sunday; Whit Monday is the day after', 'pentecost|whit sunday|whitsun', 'pfingsten|pfingstsonntag', 'pentecôte|dimanche de pentecôte', 'pentecostés'],
  'whit-monday': [E(50), '', 'whit monday|pentecost monday', 'pfingstmontag', 'lundi de pentecôte', 'lunes pentecostés', 'DE', 'Whit Monday'],
  'corpus-christi': [E(60), 'a public holiday in parts of Germany, in Austria, Poland, Portugal and others', 'corpus christi|feast of corpus christi', 'fronleichnam', 'fête-dieu', 'corpus christi|corpus', 'DE', 'Corpus Christi'],
  'mothers-day': [(y) => nth(y, 5, 0, 2), 'the second Sunday of May: Germany, Austria, Switzerland, the United States and most countries; not the United Kingdom, Ireland, France or Spain', "mother's day|mothers day|mother's day us|mother's day germany", 'muttertag|muttertag deutschland', '', ''],
  'fathers-day-us': [(y) => nth(y, 6, 0, 3), 'the third Sunday of June: the United States, the United Kingdom, France and others; in Germany it is Ascension Day', "father's day|fathers day|father's day us|father's day uk", '', '', ''],
  'mlk-day': [(y) => nth(y, 1, 1, 3), 'the third Monday of January (5 U.S.C. 6103)', 'martin luther king day|mlk day|martin luther king jr day', '', '', '', 'US', 'Martin Luther King, Jr. Day'],
  'presidents-day': [(y) => nth(y, 2, 1, 3), 'the third Monday of February (5 U.S.C. 6103)', "presidents day|president's day|presidents' day|washington's birthday", '', '', '', 'US', 'Presidents Day'],
  'memorial-day': [(y) => nth(y, 5, 1, -1), 'the last Monday of May (5 U.S.C. 6103)', 'memorial day|memorial day us', '', '', '', 'US', 'Memorial Day'],
  'labor-day-us': [(y) => nth(y, 9, 1, 1), 'the first Monday of September (5 U.S.C. 6103)', 'labor day|labor day us|us labor day|labour day canada', '', '', '', 'US', 'Labour Day'],
  'columbus-day': [(y) => nth(y, 10, 1, 2), 'the second Monday of October (5 U.S.C. 6103); in Canada this day is Thanksgiving', 'columbus day|indigenous peoples day|canadian thanksgiving|thanksgiving canada', 'thanksgiving kanada', '', '', 'CA', 'Thanksgiving'],
  thanksgiving: [(y) => nth(y, 11, 4, 4), 'the fourth Thursday of November in the United States (5 U.S.C. 6103); in Canada the second Monday of October', 'thanksgiving|thanksgiving day|us thanksgiving|thanksgiving us|american thanksgiving', 'thanksgiving|thanksgiving usa', 'thanksgiving', 'día acción gracias|thanksgiving', 'US', 'Thanksgiving Day'],
  'black-friday': [(y) => nth(y, 11, 4, 4) + D, 'the day after Thanksgiving in the United States', 'black friday', 'black friday', 'black friday', 'black friday|viernes negro'],
  'cyber-monday': [(y) => nth(y, 11, 4, 4) + 4 * D, 'the Monday after Thanksgiving in the United States', 'cyber monday', 'cyber monday', 'cyber monday', 'cyber monday'],
  'repentance-day': [(y) => { const t = utc(y, 11, 22); return t - ((dow(t) - 3 + 7) % 7) * D; }, 'the Wednesday before 23 November; a public holiday in Saxony', 'repentance and prayer day', 'buß- und bettag|buss- und bettag|buß und bettag', '', '', 'DE', 'Repentance and Prayer Day'],
  'eternity-sunday': [(y) => advent4(y) - 28 * D, 'the last Sunday before Advent', 'eternity sunday|totensonntag', 'totensonntag|ewigkeitssonntag', '', ''],
  'volkstrauertag': [(y) => advent4(y) - 35 * D, 'two Sundays before the first of Advent', 'volkstrauertag', 'volkstrauertag', '', ''],
  'erntedank': [(y) => nth(y, 10, 0, 1), 'mostly the first Sunday of October in Germany', 'erntedankfest', 'erntedank|erntedankfest', '', ''],
  'first-advent': [(y) => advent4(y) - 21 * D, '', 'first advent|first sunday of advent|advent sunday|advent start|1st advent', 'erster advent|1. advent|1 advent', 'premier dimanche de l avent', 'primer domingo adviento'],
  'second-advent': [(y) => advent4(y) - 14 * D, '', 'second advent|second sunday of advent|2nd advent', 'zweiter advent|2. advent|2 advent', '', ''],
  'third-advent': [(y) => advent4(y) - 7 * D, '', 'third advent|third sunday of advent|3rd advent', 'dritter advent|3. advent|3 advent', '', ''],
  'fourth-advent': [advent4, '', 'fourth advent|fourth sunday of advent|4th advent', 'vierter advent|4. advent|4 advent', '', ''],
});
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// one feast in one year: { id, for, a, date, all: its names in four languages, cc and listed: where a list of others has it }
export function feastsIn(y) {
  return Object.entries(FEASTS).map(([id, [rule, say, en, de, fr, es, cc, listed]]) => { const t = rule(y), date = iso(t), name = en.split('|')[0], l = (s) => (s ? s.split('|') : []); return { id: `feast:${id}:${y}`, date, for: `date of ${name.replace(/\b(easter|good|friday|monday|tuesday|wednesday|thursday|sunday|whit|christi|corpus|martin|luther|king|christmas|thanksgiving|orthodox)\b/g, (w) => w[0].toUpperCase() + w.slice(1))} ${y}`, a: `${LONG.format(t).replace(',', '')} (${date})${say ? `: ${say}` : ''}`, all: [...new Set([en, de, fr, es].flatMap(l).flatMap((x) => (/[^\x00-\x7f]/.test(x) ? [x, x.normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss'), x.replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c])] : [x])))], ...(cc ? { cc, listed } : {}) }; });
}
