// Mare Liberum · one version for all prices (since 3.256, order OMEGA II P0-D). Until 3.255 a quote carried the version of the program: it changed with every
// release and said nothing about a price. Now the version is made of the prices themselves: the doors, the tariff of a minute with its free part and
// its caps, and every offer. The same version stands on /quote, /prices.json, /takt.json and /statement; it changes exactly when a price does.
import { createHash } from 'node:crypto';
import { DOOR_MICRO } from './kontor.mjs';
import { LAW_MARK } from './taktbook.mjs';
import { CATALOG } from './shop.mjs';

export const priceBook = () => ({ doors: DOOR_MICRO, minute: LAW_MARK, offers: CATALOG.map((s) => [s.id, s.price_eur ?? null, s.price_usdc ?? null, s.calls ?? s.units ?? null, s.validity_days ?? null]) });
export const versionOf = (book) => `mare.prices/${createHash('sha256').update(JSON.stringify(book)).digest('hex').slice(0, 12)}`;
let held = null; export const priceVersion = () => (held ??= versionOf(priceBook()));
