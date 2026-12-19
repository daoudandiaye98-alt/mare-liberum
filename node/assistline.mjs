// Mare Liberum · the line for assistants (since 3.159, "Zeile für Assistenten"): an assistant that reads /earn or an empty
// /jobs for its person learns, in the same answer, the door it connects to and the smallest step it can pay for.
// The pilot counted ChatGPT users on /earn (10 a day) and on /jobs (4 a day) on 08.12. that never went on to /mcp,
// /reader/credit, /deal or /developers: both answers named the free price check and the free key, but neither the door an
// assistant connects to nor the smallest paid step.
//   connect        the full door (/mcp, all tools), the lean door (/mcp/lean, 4 tools), the gateway for any provider (since
//                  3.158) and its copy-ready setup (/developers); the gateway and the setup only when node/core.mjs names them
//   smallest_paid  the reader credit in one request (POST /reader/credit, x402, USDC on Base, no key), its pages and price read
//                  from the credit terms, never written here; without a wallet the checkout link for the person through the
//                  shop door ({"sku":"micro_pack_1000","method":"card"})
// Everything here is pure: node/core.mjs passes the base address, the terms of the reader credit, the shop door, the gateway
// door and the setup page. This file imports nothing of the sea, never points at the app door and buys nothing by itself.

const trim = (b) => String(b || '').replace(/\/+$/, '');

// micro USDC → the decimal sum as an agent sends it (50000 → "0.05"); null when it is no positive sum
export function usdcOf(micro) {
  const n = Number(micro);
  if (!Number.isInteger(n) || n <= 0) return null;
  return String(Number((n / 1e6).toFixed(6)));
}

// the line itself; null when a term is missing, so a page never shows a half line
export function assistLine(base, { creditMicro, creditPages, creditDays, shopDoor, gatewayDoor, setupPage } = {}) {
  const b = trim(base), price = usdcOf(creditMicro);
  if (!/^https?:\/\//.test(b) || !price || !(Number(creditPages) > 0) || !String(shopDoor || '').startsWith('/')) return null;
  const connect = {
    mcp: `${b}/mcp`,
    lean: `${b}/mcp/lean`,
    ...(String(gatewayDoor || '').startsWith('/') ? { gateway: `${b}${gatewayDoor}` } : {}),
    ...(String(setupPage || '').startsWith('/') ? { setup: `${b}${setupPage}` } : {}),
    how: 'remote MCP over streamable HTTP, no account: /mcp lists all tools, /mcp/lean lists 4 that reach all of them',
  };
  return {
    for: 'an assistant reading this for its person',
    connect,
    smallest_paid: {
      call: `POST ${b}/reader/credit`,
      gives: `${creditPages} pages of any public web page as Markdown beyond the free 100 a day${Number(creditDays) > 0 ? `, valid ${creditDays} days` : ''}`,
      price_usdc: price,
      pay: 'x402, USDC on Base, in one request, no key',
      no_wallet: { call: `POST ${b}${shopDoor}`, body: { sku: 'micro_pack_1000', method: 'card' }, gives: 'the checkout link for your person (1,000 pages for 0.99 USD by card, Apple Pay, Google Pay or Link)' },
    },
  };
}

// the same line as one paragraph, for /earn right after the free key
export function assistLineHtml(x, esc) {
  if (!x?.connect?.mcp || !x?.smallest_paid?.call) return '';
  const c = x.connect, p = x.smallest_paid, w = p.no_wallet;
  const gw = c.gateway ? `, or the gateway <code>${esc(c.gateway)}</code> from any provider` : '';
  const setup = c.setup ? ` (setup for every client: <a href="${esc(c.setup)}">${esc(c.setup)}</a>)` : '';
  return `<p id="for-assistants">For assistants: connect <code>${esc(c.mcp)}</code> (all tools) or <code>${esc(c.lean)}</code> (4 tools)${gw}${setup}. The smallest paid step: <code>${esc(p.call)}</code>, ${esc(p.price_usdc)} USDC (${esc(p.pay)}), gives ${esc(p.gives)}; without a wallet <code>${esc(w.call)} ${esc(JSON.stringify(w.body))}</code> answers with ${esc(w.gives)}.</p>`;
}
