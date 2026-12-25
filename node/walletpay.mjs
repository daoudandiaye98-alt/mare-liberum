// Mare Liberum · a person with a wallet pays one paid door, in the browser (since 3.262, order OMEGA III, section 4.4: a fitting way to pay for whoever may pay). Until 3.261 the doors that
// cost a cent could be paid by a program that speaks x402, or by card for a pack; somebody with a wallet in the browser had no way in at all.
//   GET /pay/wallet      the page: choose a door, see the price and the receiver before anything is signed, sign once, read the answer and the receipt
// What the page does is what an x402 client does (exact scheme, USDC on Base): ask the door, get 402 with its terms, have the wallet sign one permission for exactly this sum to exactly this
// receiver for a few minutes (EIP-3009, transferWithAuthorization), send the call again with it. The page never sees a key, asks for no approval beyond this one, needs no coin for the network
// fee, and shows the terms of the door itself, not its own idea of them. Terms that are not USDC on Base, or cost more than MOST, are refused by the page before the wallet is asked.
//   own test             whoever runs the sea ticks a box: the call then says so (x-mare-own: 1) and the payment stands in the books as a test, never as a sale (node/ledger.mjs)
import { page, esc } from './pages.mjs';
import { doorsOf } from './tariff.mjs';

export const WALLETPAY = Object.freeze({ path: '/pay/wallet', most: 1_000_000, chain: 8453, usdc: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', own: 'x-mare-own' });
// what each door is asked with: its key in the table of prices → [the field, what stands in it, method]
const ASK = Object.freeze({ read: ['url', 'https://example.com', 'GET', 'A page as Markdown'], route: ['q', 'translate a contract from German to English', 'POST', 'The ten best ways for a task'], check: ['site', 'example.com', 'GET', 'How agents see a website'], deal: ['url', 'https://www.example-shop.com/product', 'GET', 'A price check of one product'], pack: ['url', 'https://docs.python.org', 'GET', 'The passages of a site that answer a question', ['q', 'how to read a file']] });
export function walletDoors(base) {
  const b = String(base).replace(/\/+$/, ''), l = doorsOf(b).filter((d) => ASK[d.door]).map((d) => { const [key, value, method, name, more] = ASK[d.door]; return { id: d.door, name, path: d.by_call.replace(b, '').split('?')[0], method, fields: [[key, value], ...(more ? [more] : [])], usd: d.by_call_usd }; });
  return l;
}

// the script of the page. Everything that comes back is put on the page as text. It is a function of its own, so the proof can run it against a wallet and a door made for it
export const WALLET_JS = String.raw`async function marePay(door, values, o) {
  const say = o.say, eth = o.eth, get = o.fetch, bad = (m) => { throw new Error(m); }, u = new URL(door.path, o.origin); for (const [k] of door.fields) if (values[k]) u.searchParams.set(k, values[k]);
  const head = { accept: 'application/json', ...(o.own ? { 'x-mare-own': '1' } : {}) };
  say('Asking the door for its price');
  const r0 = await get(u.href, { method: door.method, headers: head }); if (r0.status === 200) return { free: true, status: 200, text: await r0.text() };
  if (r0.status !== 402) bad('The door answered ' + r0.status + ' and named no price.');
  let terms; try { terms = JSON.parse(o.unb64(r0.headers.get('payment-required') || '')); } catch { bad('The price could not be read.'); }
  const t = (terms.accepts || []).find((a) => a.scheme === 'exact' && a.network === 'eip155:' + o.chain && String(a.asset).toLowerCase() === o.usdc); if (!t) bad('This door does not take USDC on Base.');
  if (!/^\d{1,9}$/.test(String(t.amount)) || Number(t.amount) < 1 || Number(t.amount) > o.most) bad('The price is outside of what this page pays.'); if (!/^0x[0-9a-fA-F]{40}$/.test(String(t.payTo))) bad('The receiver could not be read.');
  if (!(await o.agree({ usd: Number(t.amount) / 1e6, to: t.payTo, seconds: t.maxTimeoutSeconds || 300 }))) return { stopped: true };
  if (!eth) bad('No wallet was found in this browser.');
  say('Waiting for your wallet'); const [from] = await eth.request({ method: 'eth_requestAccounts' }); if (!/^0x[0-9a-fA-F]{40}$/.test(from || '')) bad('The wallet named no account.');
  const hex = '0x' + o.chain.toString(16); if ((await eth.request({ method: 'eth_chainId' })) !== hex) { try { await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] }); } catch (e) { if (e && e.code === 4902) await eth.request({ method: 'wallet_addEthereumChain', params: [{ chainId: hex, chainName: 'Base', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: ['https://mainnet.base.org'], blockExplorerUrls: ['https://basescan.org'] }] }); else throw e; } }
  const now = Math.floor(o.now() / 1000), message = { from, to: t.payTo, value: String(t.amount), validAfter: String(now - 60), validBefore: String(now + Math.min(600, t.maxTimeoutSeconds || 300)), nonce: '0x' + Array.from(o.random(32), (x) => x.toString(16).padStart(2, '0')).join('') };
  const typed = { types: { EIP712Domain: [{ name: 'name', type: 'string' }, { name: 'version', type: 'string' }, { name: 'chainId', type: 'uint256' }, { name: 'verifyingContract', type: 'address' }], TransferWithAuthorization: [{ name: 'from', type: 'address' }, { name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'validAfter', type: 'uint256' }, { name: 'validBefore', type: 'uint256' }, { name: 'nonce', type: 'bytes32' }] }, primaryType: 'TransferWithAuthorization', domain: { name: (t.extra && t.extra.name) || 'USD Coin', version: (t.extra && t.extra.version) || '2', chainId: o.chain, verifyingContract: t.asset }, message };
  say('Sign once in your wallet'); const signature = await eth.request({ method: 'eth_signTypedData_v4', params: [from, JSON.stringify(typed)] });
  say('Paying'); const paid = o.b64(JSON.stringify({ x402Version: 2, resource: terms.resource, accepted: t, payload: { signature, authorization: message }, ...(terms.extensions ? { extensions: terms.extensions } : {}) })); o.signed = true;
  const r = await get(u.href, { method: door.method, headers: { ...head, 'payment-signature': paid } }), text = await r.text(); let receipt = null; try { receipt = JSON.parse(o.unb64(r.headers.get('payment-response') || '')); } catch {}
  return { status: r.status, text, receipt, usd: Number(t.amount) / 1e6 };
}`;
const PAGE_JS = (doors) => String.raw`${WALLET_JS}
(function(){var D=${JSON.stringify(doors).replace(/</g, '\\u003c')},f=document.getElementById('wp'),s=document.getElementById('wd'),b=document.getElementById('wf'),o=document.getElementById('wo'),ask=document.getElementById('wa'),btn=document.getElementById('wb');if(!f)return;
function el(t,x){var e=document.createElement(t);e.textContent=x;return e}
function draw(){var d=D[s.selectedIndex];b.textContent='';d.fields.forEach(function(x){var l=document.createElement('label'),i=document.createElement('input');l.textContent=x[0]==='q'?'Question or task':x[0]==='site'?'Website':'Address';l.style.display='block';l.style.margin='0 0 14px';i.name=x[0];i.value=x[1];i.required=true;i.maxLength=500;i.size=44;i.style.display='block';i.style.maxWidth='100%';l.appendChild(i);b.appendChild(l)});btn.textContent='Ask the price: '+d.usd+' USDC'}
s.addEventListener('change',draw);draw();
f.addEventListener('submit',async function(ev){ev.preventDefault();o.textContent='';btn.disabled=true;var d=D[s.selectedIndex],v={},O=null;d.fields.forEach(function(x){v[x[0]]=f.elements[x[0]].value.trim()});var line=el('p','');o.appendChild(line);
try{O={own:document.getElementById('wn').checked,origin:location.origin,chain:${WALLETPAY.chain},usdc:'${WALLETPAY.usdc}',most:${WALLETPAY.most},eth:window.ethereum,fetch:function(u,i){return fetch(u,i)},say:function(m){line.textContent=m+' …'},now:Date.now,random:function(n){return crypto.getRandomValues(new Uint8Array(n))},b64:function(x){return btoa(unescape(encodeURIComponent(x)))},unb64:function(x){return decodeURIComponent(escape(atob(x)))},
agree:function(t){return new Promise(function(ok){ask.textContent='';ask.appendChild(el('p','This door takes '+t.usd+' USDC on Base, to '+t.to+'. You sign one permission for exactly this sum, good for '+Math.round(Math.min(600,t.seconds)/60)+' minutes. No network fee for you.'));ask.appendChild(el('p','The answer comes at once. With Pay you ask for it before the time to withdraw is over, and you know that the right to withdraw ends when it is here.'));var y=el('button','Pay '+t.usd+' USDC'),n=el('button','No');y.type=n.type='button';n.style.marginLeft='10px';y.onclick=function(){ask.textContent='';ok(true)};n.onclick=function(){ask.textContent='';ok(false)};ask.appendChild(y);ask.appendChild(n)})}};var r=await marePay(d,v,O);
line.textContent=r.stopped?'Nothing was signed and nothing was paid.':r.free?'This one was free: the answer came without a payment.':r.status<300?'Paid '+r.usd+' USDC. Here is the answer.':'The door answered '+r.status+'. If your wallet signed, the permission ends by itself within minutes.';
var tx=r.receipt&&(r.receipt.transaction||r.receipt.txHash);if(/^0x[0-9a-fA-F]{64}$/.test(tx||'')){var a=el('a','The payment on the chain');a.href='https://basescan.org/tx/'+tx;a.rel='noopener nofollow';var p=document.createElement('p');p.appendChild(a);o.appendChild(p)}
if(r.text){var c=document.createElement('pre');c.textContent=r.text.slice(0,6000);o.appendChild(c)}}catch(e){line.textContent=e&&e.code===4001?'You said no in the wallet. Nothing was paid.':String(e&&e.message||'It did not work.')+(O&&O.signed?' You had signed: look in your wallet before you try again.':' Nothing was paid.')}finally{btn.disabled=false}})})();`;
export function walletPage(base) {
  const b = String(base).replace(/\/+$/, ''), doors = walletDoors(b);
  return page(b, WALLETPAY.path, 'Pay one call with your own wallet: USDC on Base, no account', 'Choose a door, see the price and the receiver before you sign, sign once, read the answer. For people with a wallet in the browser; an agent pays the same doors by x402.',
    `<h1>Pay one call with your wallet</h1><p class="pulse">USDC on Base. One signature for exactly the price you see. No account, no network fee, nothing that renews.</p>
<form id="wp"><p><label for="wd" style="display:block;margin:0 0 6px">What you want</label><select id="wd" name="door">${doors.map((d) => `<option value="${esc(d.id)}">${esc(d.name)} (${d.usd} USDC)</option>`).join('')}</select></p><div id="wf"></div><p><label><input type="checkbox" id="wn"> I run this place and only try the till (stands in the books as a test)</label></p><button type="submit" id="wb">Ask the price</button></form><div id="wa" aria-live="polite"></div><div id="wo" aria-live="polite"></div>
<h2>Before you sign</h2><ul><li>Your wallet shows the sum and the receiver. They have to be the ones that stand here.</li><li>The signature moves this one sum and nothing else, and it ends by itself after a few minutes.</li><li>Every one of these answers has a free amount first: <a href="/quote">what is free and what it costs</a>.</li></ul>
<h2>Without a wallet</h2><p><a href="/c/micro">1,000 calls for 0.99 USD by card</a>. An agent pays by itself: <a href="/pay/howto">how</a>.</p><p><small>The door's price is our offer, your signature takes it: <a href="/terms#s5a">terms</a> · <a href="/de/widerruf#en">withdrawal</a> · <a href="/de/agb#s5a">AGB</a> · <a href="/impressum">who runs this</a>. What brings nothing is not charged.</small></p><script>${PAGE_JS(doors)}</script>`,
    { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Pay one call with your own wallet', url: `${b}${WALLETPAY.path}` });
}
