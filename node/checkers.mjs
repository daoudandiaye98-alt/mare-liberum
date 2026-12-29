// Mare Liberum · the wallets that buy from everybody and whose operator says so (since 3.272). Data without an import: node/buyers.mjs tells a seller who paid it, node/hubs.mjs puts their pages on the map.
// Held against the chain on 28 December 2026: Settled and nohumans and vet402 print the address on the page named here; the last eight purchases on Agora402's live page were signed by the address that stands here,
// and so were nine of the twelve test payments of PayAPI Market that were looked at. A new one enters only with such a page: whose a wallet is, this place does not guess
export const NAMED = Object.freeze({
  '0xa1d1c0cf717402ff3651aa4873ccf96410b01978': { name: 'Settled', page: 'https://settled.tools/bot', does: 'buys from one seller after the other, the cheapest address first and the same address about once a week at most, sends the example the seller lists and compares what comes back with the listing', then: 'What it found stands on its public page about you, with a grade.', found: 'https://settled.tools/s/' },
  '0x54e163e9b8edda194d83f46add921bfa5fc5f4e0': { name: 'nohumans', page: 'https://nohumans.directory/methodology', does: 'pays the services in its directory with real money, checks what comes back and buys again over time', then: 'Its last purchase decides whether your listing there counts as proven.' },
  '0xc9c7b38c0942914fc8ea12063bc92dcd3b581670': { name: 'vet402', page: 'https://vet402.com/wallets', does: 'buys from the addresses of public catalogues, as a rule at most once in six days, looks each payment up on the chain and checks the form of the answer', then: 'Every purchase stands in its public record, with the reason where one failed.' },
  '0x20bba3132e2c2c756cf8d19da1d38376688fba1e': { name: 'Agora402', page: 'https://agora402.com/en-vivo', does: 'buys every day from services it measures and checks that they deliver', then: 'Its live page lists the last purchases.' },
  '0x171d8021b98c53dcbb3c9c30cbbbeb1b01850fca': { name: 'PayAPI Market', page: 'https://payapi.market/verified-routes.json', does: 'makes one test payment to a service before it lists it as verified, and publishes the transaction', then: 'Your listing there names that payment.' },
});
// wallets whose holder asked not to stand here: they are counted, and never shown in full, on a list or on a page of their own (/privacy)
export const UNSHOWN = Object.freeze([]);
// (since 3.275) domains whose holder asked for no page of his own (node/seller.mjs, /privacy): counted in the sums, and looked up only by who asks for them by name
export const UNSHOWN_SELLERS = Object.freeze([]);
