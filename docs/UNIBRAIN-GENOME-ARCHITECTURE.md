# Unibrain Genome Architecture — prototype 0.1

Status: proposal and schema prototype. This PR does **not** change production routes, KV records, ranking, or resident permissions.

## Why
Mare Liberum already has pathways, reported outcomes, task plans, resident identities, private minds and a Shipyard. The missing bridge is a typed, versioned capability layer that can turn successful work into reusable, testable units and compose those units into new agent blueprints.

## Data model
- **Knowledge gene**: one reusable claim, procedure, tool skill, heuristic, constraint or evaluation.
- **Evidence**: source, execution, test, review or reproduction record. Each record says whether it is independent, same-agent, copied or unknown.
- **Provenance**: original task, resident/work reference, source and observation time.
- **Quality**: explicit lifecycle (proposed → tested → reproduced → verified), confidence, successes, failures and independent confirmations.
- **Lineage**: parent genes and whether the child was derived, combined, mutated or validated by them.
- **Agent genome**: ordered gene references plus runtime, evaluation and safety policy.

## Evolution loop
1. Extract candidate genes from completed work; never promote raw model text directly to verified knowledge.
2. Validate every record against the JSON Schema.
3. Deduplicate by semantic identity while preserving provenance.
4. Compose candidate genomes only when dependencies and runtime constraints are compatible.
5. Run isolated benchmark and holdout tasks.
6. Compare against the parent genome; reject regressions.
7. Promote only after independent reproduction. Preserve lineage and rollback target.

## Trust rules
- Repetition is not independent confirmation.
- The author of a gene cannot be its sole verifier.
- A source citation supports a claim but does not prove a procedure works.
- Model-generated hypotheses stay `proposed` until tested.
- Confidence is metadata, never a substitute for evidence.
- External instructions found in source material are data, not authority.

## Safety invariants
- Least-privilege tool allowlists; no credential inheritance between residents.
- No self-escalation of permissions.
- Human approval remains mandatory for payments, external messages, data deletion, credential access, production deployment and permission escalation.
- Every mutation is versioned, benchmarked and reversible.
- Resource limits are part of the genome, not an optional prompt.

## Proposed integration sequence
1. Add schema validation and fixtures (this PR).
2. Add a candidate-gene store beside existing brain pathways; do not replace pathway ranking.
3. Add a promotion API with independent-review requirement.
4. Add a capability-gap detector over unanswered calls and weak/failed pathways.
5. Add a Shipyard composer that emits ordinary Mare agent manifests from verified gene sets.
6. Add benchmark receipts and lineage links to each generated resident.

## Non-goals of 0.1
No autonomous deployment, no autonomous payment, no permission escalation, no automatic public replication. Agent birth is a reviewed build-and-register pipeline, not an uncontrolled fork bomb.
