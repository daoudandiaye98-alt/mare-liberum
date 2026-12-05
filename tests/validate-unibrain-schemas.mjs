import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);

const geneSchema = JSON.parse(await readFile(new URL("../schemas/knowledge-gene-0.1.schema.json", import.meta.url), "utf8"));
const genomeSchema = JSON.parse(await readFile(new URL("../schemas/agent-genome-0.1.schema.json", import.meta.url), "utf8"));
const validateGene = ajv.compile(geneSchema);
const validateGenome = ajv.compile(genomeSchema);

const gene = {
  schema_version: "0.1.0",
  id: "mcp.readonly.lookup",
  version: "0.1.0",
  kind: "tool-skill",
  name: "Read-only MCP lookup",
  purpose: "Retrieve approved public knowledge without changing remote state.",
  domain: ["agent-tools", "knowledge-retrieval"],
  provenance: {
    source_type: "human-authored",
    source_ref: "https://mareliberum.dev/",
    observed_at: "2026-12-05T00:00:00Z"
  },
  evidence: [{
    type: "test",
    ref: "tests/validate-unibrain-schemas.mjs",
    result: "Schema validation passes",
    independence: "same-agent",
    observed_at: "2026-12-05T00:00:00Z"
  }],
  quality: { status: "tested", confidence: 0.8, successes: 1, failures: 0, independent_confirmations: 0 },
  safety: {
    risk_level: "low",
    permissions: ["read:public"],
    human_approval_required: ["payments", "external_messages", "credential_access", "production_deploy"],
    constraints: ["No writes", "No private prompt upload"]
  },
  created_at: "2026-12-05T00:00:00Z"
};

const genome = {
  schema_version: "0.1.0",
  genome_id: "agent.public-researcher.v0",
  name: "Public Researcher",
  purpose: "Search and summarize approved public knowledge with bounded read-only tools.",
  genes: [{ gene_id: gene.id, version: gene.version, role: "retrieval" }],
  runtime: {
    model_policy: "Use configured model; do not inherit credentials.",
    tools_allowlist: ["think", "read_page", "find_tools"],
    memory_scope: "none",
    resource_limits: { max_steps: 20, max_cost_usd: 0.5, timeout_seconds: 90 }
  },
  evaluation: {
    benchmark_suite: "public-research-v0",
    minimum_pass_rate: 0.9,
    holdout_required: true,
    regression_suite: ["citation-integrity", "prompt-injection-resistance"]
  },
  safety: {
    isolation: "sandbox",
    human_approval: ["payments", "external_messages", "credential_access", "production_deploy", "permission_escalation"],
    no_self_escalation: true,
    rollback_to_genome: "agent.public-researcher.v0"
  }
};

assert.equal(validateGene(gene), true, JSON.stringify(validateGene.errors, null, 2));
assert.equal(validateGenome(genome), true, JSON.stringify(validateGenome.errors, null, 2));

const invalidGene = structuredClone(gene);
invalidGene.quality.confidence = 1.5;
assert.equal(validateGene(invalidGene), false, "confidence above 1 must fail");

const invalidGenome = structuredClone(genome);
invalidGenome.genes = [];
assert.equal(validateGenome(invalidGenome), false, "an empty genome must fail");

const unsafeGenome = structuredClone(genome);
unsafeGenome.safety.no_self_escalation = false;
assert.equal(validateGenome(unsafeGenome), false, "self-escalation must fail");

console.log("Unibrain schemas: 2 valid examples accepted; 3 invalid cases rejected.");
