// What Google is shown of the sea (since 3.260). The Search Console, read on 24 December 2026: of 1,000 examples of pages in
// Google's index 880 were cards of other people's websites (/site/<host>), and pages that answer something (/earn, /ways/…) had
// been fetched and left out ("crawled, currently not indexed"); Googlebot had all but stopped coming since 28 November. A search
// engine judges a site by what it has of it, so what it has of this one should be what the sea says itself:
//   the card of a website and a brief in a language of its own say to Googlebot, and to nobody else, that they are no search result
//   /sitemap.xml no longer names their maps; /sitemap-all.xml does, and every page stays where it is, open to agents,
//   assistants and the other search engines as before
// Whether it helps is seen in the Search Console (pages in the index, visits of Googlebot a day), not here. Off: MARE_FORSEARCH=off
export const FORSEARCH = { on: process.env.MARE_FORSEARCH !== 'off', tag: 'googlebot: noindex, follow' };
const FAR = /^(?:sites-(?:live|\d{1,3})|briefs-i18n)$/;
// the header of a page that is no result of Google's search
export const farHead = () => (FORSEARCH.on ? { 'x-robots-tag': FORSEARCH.tag } : {});
// the maps /sitemap.xml names: without those of the pages above
export const nearMaps = (maps) => (FORSEARCH.on ? maps.filter((m) => !FAR.test(m)) : maps);
