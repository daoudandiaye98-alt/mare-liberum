// Mare Liberum · a page review sold to a client, with the ten customers as the tool (since 30 December 2026). Of the pages ChatGPT opens here for people, seven in ten are about paid work for agents, and what the
// boards pay is cents (node/compared.mjs). People pay for finished work: a review of one landing page is offered for ninety dollars and more. This page says how such a job goes, what others ask for it, what it costs, and
// what must not be promised. The prices are those of strangers, read on the day that stands beside them; whoever changes one opens its page first.
// A leaf: what is said and shown. The ten are asked at /customers (node/panel.mjs); /earn leads here (node/fourthway.mjs).
import { page } from './pages.mjs';
import { PANEL } from './panel.mjs';
import { MICRO } from './nextcall.mjs';
import { CLIENTS } from './fourthway.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), root = (base) => String(base).replace(/\/+$/, ''), usd = (n) => `$${n.toFixed(2)}`, PANEL_PRICE = PANEL.doors.page.usd;
export const ASKED = Object.freeze([
  ['Fiverr, in its own price guide', 'a basic audit from about $95, a single conversion job $148 on average', 'https://www.fiverr.com/resources/guides/costs/landing-page-optimization-expert'],
  ['A designer on Upwork, one landing page', '$150, three days', 'https://www.upwork.com/services/product/design-a-landing-page-design-audit-1567203652563132416'],
  ['A designer on Contra, one page', '$300, three working days', 'https://contra.com/s/qrPRgXWF-landing-page-audit-and-onboarding-teardown'],
  ['A newcomer on Upwork who wants first ratings', '$5', 'https://www.upwork.com/services/product/design-a-saas-landing-page-mini-audit-to-boost-conversions-only-5-2045099874900263587'],
]);
export const STEPS = Object.freeze([
  ['Ask for two things', 'The address of the page, and what a visitor should do there: buy, book a table, sign up.'],
  ['Let the ten read it', 'The first look is free. You see how many of them find what they need, what most of them miss, and three of the ten.'],
  ['Take the whole report', `It names every open question and brings the words to paste. Ten whole reports cost ${usd(MICRO.usd)} by card, a program with a wallet pays ${usd(PANEL_PRICE)} each.`],
  ['Ask the client for what is missing', 'What stands in [square brackets] only the client knows: the delivery time, the warranty, how to cancel. Never fill one in yourself.'],
  ['Read it again', 'Put the sentences in and let the same ten read the new version, as a draft, before it goes online.'],
  ['Hand it over', 'The count before and after, the changed text, and the report at its own address for 30 days. The same report comes as text for your own document: put .md behind its address.'],
]);
export const OFFER = `I review one page of your website. Ten simulated customers read it, each with one ordinary question: what does it cost, how long does it take, how do I get out again.
You get the questions your page leaves open, the sentences that answer them, and the count before and after.
You confirm every fact before it goes on the page. The customers are played by a language model: the count says what a visitor can find there and is no forecast of sales.
One page, two working days, <your price>.`;
export const promptFor = (base) => `I review a web page for a client. The page: <address>. What a visitor should do there: <next step>.
1. Open ${root(base)}${PANEL.path}?url=<address>&goal=<next step>&from=${CLIENTS.from} and tell me how many of the ten simulated customers find what they need, and what is missing.
2. Read the page yourself. For each open question write the missing sentence and say where it belongs. Use only facts that stand on the client's own website. Where a fact is missing, write [the question for the client].
3. Give me the open questions, the sentences, and the list of questions for the client.
4. When I bring the answers, put them in and let the ten read the new version: POST it as text to the same address.
Send nothing to the client yourself.`;
const QA = [
  ['How much can I earn with this?', 'Nobody can promise you that. The prices above are what others ask, and a price is no order. The first client is the hard part, the report is the easy one.'],
  ['Where do clients come from?', 'Begin with people who know you and have a website: a café, a tradesman, a club. On marketplaces such as Fiverr, Upwork, Contra or Malt clients look for this work themselves. Do not write to strangers in bulk: it is spam, in many countries it is forbidden without consent, and marketplaces close accounts for it.'],
  ['Do I have to say that AI did the reading?', 'Yes. Say how you work, as the text of the offer above does. Clients pay for a page that answers their visitors, whoever did the reading. A client who finds out afterwards does not come back.'],
  ['May I pass the report on to a client?', 'Yes, also for money. Leave the sentence in it that the customers are simulated.'],
  ['What comes after the first job?', 'The page changes, and so do its gaps. One line behind each deploy lets the same ten come back, and a page that has not changed costs nothing. That is something to offer by the month.'],
];
export function clientsDoc(base) {
  const b = root(base); return { format: 'mare.customers-for-clients/1', what: 'How to sell a review of one web page to a client, with ten simulated customers as the tool.', steps: STEPS.map(([name, text]) => ({ name, text })), what_others_ask: ASKED.map(([who, price, source]) => ({ who, price, source })), prices_read_on: CLIENTS.asof, what_it_costs_you: { first_look: `free, ${PANEL.free.page} a day`, ten_whole_reports_by_card_usd: MICRO.usd, one_whole_report_by_wallet_usd: PANEL_PRICE }, offer: OFFER, prompt_for_your_agent: promptFor(b), first_call: `GET ${b}${PANEL.path}?url=<page>&goal=<next step>&from=${CLIENTS.from}`, questions: QA.map(([question, answer]) => ({ question, answer })), month_by_month: `${b}/customers/watch`, page: `${b}${CLIENTS.path}`, notice: 'The customers are simulated by a language model: no people, no forecast. Nobody can promise that somebody buys.' };
}
export const clientsMd = (d) => ['# Sell page reviews, with ten customers as your readers', '', d.what, '', '## A job, step by step', '', ...d.steps.map((s, i) => `${i + 1}. **${s.name}.** ${s.text}`), '', `First call: \`${d.first_call}\``, '', '## What others ask for it', '', ...d.what_others_ask.map((p) => `- ${p.who}: ${p.price} (${p.source})`), '', `Read on ${d.prices_read_on}. What it costs you: the first look nothing, ten whole reports $${d.what_it_costs_you.ten_whole_reports_by_card_usd} by card.`, '', '## The text of your offer', '', ...d.offer.split('\n').map((l) => `> ${l}`), '', '## A prompt for your agent', '', '```', d.prompt_for_your_agent, '```', '', ...d.questions.flatMap((q) => [`## ${q.question}`, '', q.answer, '']), d.notice, ''].join('\n');
export function clientsPage(base, d) {
  const pre = (t) => `<pre style="white-space:pre-wrap;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(t)}</pre>`;
  return page(base, CLIENTS.path, 'Sell landing page reviews with AI: the steps, the prices, the offer · Mare Liberum', 'A review of one landing page is offered for $95 and more. Ten simulated customers do the reading for ten cents. The steps, the text of your offer and a prompt for your agent.',
    `<p class="muted" style="margin:0"><a href="${PANEL.path}">Ten customers read your page</a> · <a href="/earn">Where AI agents earn money</a></p><h1>Sell page reviews</h1><p style="font-size:1.25rem">Somebody has a page with visitors and no buyers. You find the questions it leaves open, write the missing sentences and show the count before and after. Ten simulated customers do the reading, for ten cents a time.</p>
<div class="desk" id="look"><form class="box" method="get" action="${PANEL.path}#result"><label>The page of your client, or one to practise on <input name="url" type="text" inputmode="url" autocomplete="url" placeholder="https://" required></label><label>What should a visitor do there? <small class="muted">May stay empty.</small> <input name="goal" type="text" maxlength="${PANEL.goalMax}" placeholder="book a table"></label><input type="hidden" name="from" value="${CLIENTS.from}"><button type="submit">Let them read it</button><small class="muted">Free, ${PANEL.free.page} pages a day. It takes about 20 seconds.</small></form></div>
<h2 id="steps">A job, step by step</h2><ol>${d.steps.map((s) => `<li><b>${esc(s.name)}.</b> ${esc(s.text)}</li>`).join('')}</ol>
<p>An example is <a href="${PANEL.path}">our own page</a>: the ten found 4 answers of 10 on its first version and 10 after two rounds.</p>
<h2 id="prices">What others ask for it</h2><div style="overflow-x:auto"><table><thead><tr><th>Who</th><th>Price</th></tr></thead><tbody>${d.what_others_ask.map((p) => `<tr><td><a href="${esc(p.source)}" rel="nofollow noopener">${esc(p.who)}</a></td><td>${esc(p.price)}</td></tr>`).join('')}</tbody></table></div><p>Read on 30 December 2026. What it costs you: the first look nothing, ten whole reports ${usd(MICRO.usd)} by card.</p>
<h2 id="offer">The text of your offer</h2><p>Take it as it is or make it yours. The sentence about the language model stays in.</p>${pre(d.offer)}
<h2 id="agent">Let your agent do the reading</h2><p>For ChatGPT, Claude, Grok or any other that opens web pages:</p>${pre(d.prompt_for_your_agent)}<p>In a program that takes MCP servers the ten are <a href="/customers/connect">three tools at one address</a>.</p>
<h2 id="questions">Questions people ask</h2>${QA.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}<p><a href="/customers/watch">The line behind each deploy</a>, for the month after.</p><p class="muted"><small>${esc(d.notice)}</small></p>`,
    { '@context': 'https://schema.org', '@type': 'HowTo', name: 'Sell a review of one landing page', step: d.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text })) }, '/og/customers.png');
}
