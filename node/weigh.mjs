// Mare Liberum · what the pages of one request weigh (since 3.102): the reader (node/lens.mjs) adds each page it read as HTML bytes
// and Markdown characters to the store of the request it serves, also where a door builds a context of its own (the MCP tools);
// the cost headers of the answer (node/shop.mjs, node/core.mjs withCost) read it. Nothing outside the request sees it.
import { AsyncLocalStorage } from 'node:async_hooks';
export const WEIGHT = new AsyncLocalStorage();
export const newWeight = () => ({ htmlBytes: 0, mdChars: 0, pages: 0 });
