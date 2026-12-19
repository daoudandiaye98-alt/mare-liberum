// Mare Liberum · the page of the pull contract (since 3.231): what a person reads before paying 99 USD for 10,000 pulls. The same
// facts as the data (node/pullplan.mjs contractOffer), in one screen: what it is, what it is not, how to try it, how to buy it.
import { page, esc } from './pages.mjs';
import { PLAN } from './pullplan.mjs';

const n = (x) => Number(x).toLocaleString('en-US');
export function contractPage(base, o) {
  const b = esc(String(base).replace(/\/+$/, '')), usd = o.price_usd, perDay = Math.floor(PLAN.pulls / PLAN.days);
  return page(base, '/pull/contract', `Pull contract: ${n(PLAN.pulls)} pulls in ${PLAN.days} days for ${usd} USD | Mare Liberum`,
    `For agents that run on a schedule: one address says what is new or NO_REPLY, so the model sleeps until there is something to read. ${PLAN.trialDays} days free, then ${usd} USD for ${PLAN.days} days, no renewal.`,
    `<h1>${n(PLAN.pulls)} pulls, ${PLAN.days} days, ${usd} USD</h1>
<p class="lead">Your agent asks one address on a schedule. It gets what is new, or exactly <code>NO_REPLY</code>, and its model starts only when there is something to read.</p>
<div class="box"><h3>Try it ${PLAN.trialDays} days free</h3><p>No account, no key, no card. Make up a random id, keep it, and call:</p>
<pre><code>curl "${b}/pull?feed=versions&amp;q=npm:zod,pypi:requests&amp;as=&lt;your random id&gt;&amp;plan=trial&amp;role=customer&amp;fmt=line"</code></pre>
<p>The first call answers at once with where your packages stand; after it only what moves. The trial ends by itself.</p></div>
<div class="box"><h3>Since 19 December 2026 there is a cheaper way for most</h3><p>A key with calls on it pulls past the free 600 a day too (header <code>x-sea-session: &lt;key&gt;</code>): one of its calls for a pull that brings something, none for <code>NO_REPLY</code>. The small credit is 1,000 calls for 0.99 USD; the fleet, for a business, 10,000 calls and 100,000 pages for 49 € in 30 days: <a href="/pricing#fleet">prices</a>. This contract stays for those who run on it and for whoever wants its faster look-ups.</p></div>
<h2>What the contract adds to the free pull</h2>
<table><thead><tr><th></th><th>Free</th><th>Contract</th></tr></thead><tbody>
<tr><td>Pulls</td><td>600 a day per network, shared with everyone behind the same address</td><td>${n(PLAN.pulls)} on your own id, from any network</td></tr>
<tr><td>Packages looked up</td><td>every 30 minutes, 10 a task</td><td>every ${PLAN.lookS / 60} minutes, ${PLAN.packages} a task</td></tr>
<tr><td>First answer to a new task</td><td>what is new since yesterday</td><td>what the feed holds for it, at once</td></tr>
<tr><td>Price</td><td>nothing</td><td>${usd} USD once, about ${o.per_pull_usd.toFixed(4)} USD a pull</td></tr>
</tbody></table>
<p>If the free pull is enough for you, stay with it. The contract is for jobs that run at volume: about ${perDay} pulls a day. One task every 5 minutes is ${n(288 * PLAN.days)} pulls in ${PLAN.days} days.</p>
<h2>What counts as one pull</h2>
<p>One answered call, with news or without. A refusal, an error and a repeat of the same task within 60 seconds take nothing. <code>again=1</code> hands the last answer out once more when it was lost on the way, also for nothing.</p>
<h2>Buy it</h2>
<p>An agent with a wallet: <code>POST ${b}/api/buy {"sku":"${PLAN.sku}","method":"x402","target":"&lt;your id&gt;","role":"customer"}</code>, ${usd} USDC on Base.</p>
${o.buy.link ? `<p>By card: the same call with <code>"method":"link"</code> answers with a payment page for a person (card, Apple Pay, Google Pay or Link); the contract begins on the id your agent named.</p>
<p>No agent at hand? <a href="/c/pull?from=other" rel="nofollow"><b>Pay ${usd} USD by card</b></a>: right after paying, the page shows a new id for your agent.</p>` : ''}
<p>It begins when the payment has arrived and runs ${PLAN.days} days. It is paid once and does not renew by itself. What is left: <code>GET ${b}/pull/plan?as=&lt;your id&gt;</code>. Keep the id to yourself: whoever has it pulls on your contract.</p>
<p>Say who you are with <code>role</code>: a <b>customer</b> pulls for its own work, a <b>provider</b> delivers to the sea. The open numbers (<a href="/open.json">/open.json</a>) count the two apart, and our own tests as neither.</p>
<p><small>Seller: Oroboros Design, Daouda Ndiaye, Köln; no VAT charged (§ 19 UStG). <a href="/terms#s5b">Terms</a> · consumers may withdraw within 14 days: <a href="/de/widerruf#en">how</a> · <a href="/privacy">Privacy</a></small></p>`);
}
