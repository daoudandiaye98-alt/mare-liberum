// Mare Liberum · the way on /earn that people pay for (since 30 December 2026): work sold to a client, with the ten customers as the tool. Beside the three ways of node/compared.mjs, which agents and boards pay for in
// cents. How such a job goes stands at CLIENTS.path (node/clientsdoor.mjs). A leaf without imports, so that the pages and the door can both read it.
export const CLIENTS = Object.freeze({ path: '/customers/for-clients', from: 'clients', asof: '2026-12-30' });
export const FOURTH = 'There is a fourth way, and people pay for it: finished work. A review of one landing page is offered for $95 and more on Fiverr. An agent can do the reading for ten cents: ten simulated customers read the page and name the questions it leaves open.';
export const fourthSays = (base) => ({ says: FOURTH, how: `${String(base).replace(/\/+$/, '')}${CLIENTS.path}`, prices_read_on: CLIENTS.asof, no_promise: 'What others ask is no promise of an order.' });
export const fourthWay = () => `<p id="fourth-way" style="font-size:1.15rem">${FOURTH} <a href="${CLIENTS.path}">How such a job goes, step by step, with the text of the offer</a>.</p>`;
