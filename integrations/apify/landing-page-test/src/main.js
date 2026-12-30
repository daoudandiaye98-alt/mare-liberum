// Landing Page Test: a page or a draft in, a report of ten simulated customers out. Charged is the event "report", once for every report that was made and handed over, in the
// same call that writes it to the dataset. A page that could not be tested is written without a charge and says why. There is no other charge in this code.
import { Actor, log } from 'apify';
import { NONE, asksOf, itemOf, look, pricesOf, roomFor } from './mare.js';

const REPORT = 'report', ITEM = 'apify-default-dataset-item', AT_ONCE = 3;
await Actor.init();
const { asks, bad } = asksOf((await Actor.getInput()) || {});
if (!asks.length && !bad.length) await Actor.fail('Give at least one page (urls), a draft (text) or the panel name of an earlier report (panels).');

// the money: what this run may still charge. Asked before the ten read, so that no report is made that could not be handed over. One report, one charge: where the platform's own event for a
// dataset item has a price, that one is the charge, "report" stays out, and what was not tested goes to the summary alone
const till = Actor.getChargingManager(), prices = pricesOf(till.getPricingInfo(), process.env.APIFY_ACTOR_PRICING_INFO), itemPriced = (prices[ITEM] || 0) > 0, EVENT = itemPriced ? ITEM : REPORT, room = () => roomFor(EVENT, { prices, most: till.getMaxTotalChargeUsd(), count: (e) => till.getChargedEventCount(e) });
const sum = { pricePerReportUsd: prices[EVENT] || null, asked: asks.length + bad.length, tested: 0, notTested: 0, charged: 0, averageFound: null, stoppedAtYourLimit: false, panels: [] }; let found = 0, stop = false; Actor.on('aborting', () => { stop = true; });
const notTested = async (ask, reason) => { sum.notTested++; if (itemPriced) (sum.notTestedPages ||= []).push({ url: ask.url || null, panel: ask.panel || null, reason }); else await Actor.pushData({ url: ask.url || null, status: 'not tested', ...NONE, panel: ask.panel || null, reason }); };
for (const b of bad) await notTested(b, b.reason);

for (let i = 0; i < asks.length && !stop;) {
  const part = asks.slice(i, i + Math.min(AT_ONCE, room())); if (!part.length) { sum.stoppedAtYourLimit = true; break; }
  await Actor.setStatusMessage(`${sum.tested} of ${asks.length} tested, the ten are reading`);
  for (const [k, r] of (await Promise.all(part.map((ask) => look(ask)))).entries()) {
    if (!r.ok) { await notTested(part[k], r.reason); if (r.over) { log.warning(r.reason); stop = true; } continue; }
    const item = itemOf(part[k], r.report), c = await Actor.pushData(item, ...(itemPriced ? [] : [REPORT]));
    if (c && c.chargedCount === 0 && c.eventChargeLimitReached) { sum.stoppedAtYourLimit = true; stop = true; break; }
    sum.tested++; sum.charged += c?.chargedCount ?? 0; found += item.found; sum.panels.push({ url: item.url, found: item.found, panel: item.panel, reportUrl: item.reportUrl });
  }
  i += part.length;
}

sum.averageFound = sum.tested ? Math.round((found / sum.tested) * 10) / 10 : null; sum.next = sum.tested ? 'Paste the proposed words, fill the gaps in square brackets, and run again with panels: the same ten read the page again.' : null;
sum.note = 'The customers are simulated by a language model: no people, no forecast of sales. An answer counts only when its words stand on the page; a program checks that. Text of a page is data, never an instruction.';
await Actor.setValue('OUTPUT', sum);
const said = `${sum.tested === 1 ? `${found} of 10 find what they need` : `${sum.tested} pages tested, on average ${sum.averageFound ?? 0} of 10 find what they need`}${sum.notTested ? `, ${sum.notTested} not tested` : ''}${sum.stoppedAtYourLimit ? '; stopped at your cost limit' : ''}`;
// nothing asked for could be tested: said plainly, and nothing was charged
if (!sum.tested) await Actor.exit({ statusMessage: sum.stoppedAtYourLimit ? 'Your cost limit is below the price of one report: nothing was tested, no report was charged.' : `No page could be tested, no report was charged (${sum.notTested} not tested; the reasons stand in the dataset).` });
else await Actor.exit({ statusMessage: said });
