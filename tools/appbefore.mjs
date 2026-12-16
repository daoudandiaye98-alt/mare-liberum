// Mare Liberum · the app door's tool list as it was reviewed before 3.226: the description of search had another last sentence and its
// schema one switch more (partner registries, which this door no longer asks, tools/appdoor-proof.mjs). Proofs that hold the rest of the
// door byte for byte to an older tree read both sides through this; a text that is the old one already stays as it is.
export const appBefore = (t) => String(t).replaceAll('first-hand prices and traces. Only the index of this node answers.', 'first-hand prices and traces. Partner registries are asked live as well.')
  .replace(/(?<!"federated":\{"type":"boolean","description":"true \(default\) = also ask the partner registries live"\},)"paid":\{"type":"boolean","description":"true = only resources with payment terms"\}/g, '"federated":{"type":"boolean","description":"true (default) = also ask the partner registries live"},"paid":{"type":"boolean","description":"true = only resources with payment terms"}');
