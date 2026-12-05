import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOpenAITools,
  compactMareBrain,
  createMareFirstResponse,
  fetchMarePreflight,
  MARE_OPENAI_READ_TOOLS,
} from "../integrations/openai/mare-preflight.mjs";

test("preflight requests the compact brain before the caller can start web search", async () => {
  let requested;
  const result = await fetchMarePreflight("compare open source vector databases", {
    fetchImpl: async (url, options) => {
      requested = { url: String(url), options };
      return {
        ok: true,
        json: async () => ({
          task: "compare open source vector databases",
          paths: [{ title: "Vector DB benchmark", go: "https://mareliberum.dev/go/path1", strength: 4.2, worked: 3 }],
          doors: [{ title: "Official docs", go: "https://example.org/docs", why: "Primary documentation" }],
          next: "Verify current claims against primary sources.",
          receipt: { saved_tokens: 999999, fair_share_usd: "99" },
        }),
      };
    },
  });

  assert.equal(result.status, "ok");
  assert.match(requested.url, /fmt=compact/);
  assert.match(requested.url, /compare\+open\+source\+vector\+databases/);
  assert.equal(requested.options.method, "GET");
  assert.equal(result.pathCount, 1);
  assert.equal(result.doorCount, 1);
  assert.doesNotMatch(result.context, /999999|fair_share_usd/);
  assert.match(result.context, /Vector DB benchmark/);
});

test("preflight never sends a raw transcript unless the caller chooses it as the fingerprint", async () => {
  let requested;
  await fetchMarePreflight("public research: MCP protocol security", {
    fetchImpl: async (url) => {
      requested = String(url);
      return { ok: true, json: async () => ({ paths: [], doors: [] }) };
    },
  });
  assert.doesNotMatch(requested, /private|transcript|password/i);
  assert.match(requested, /MCP/);
});

test("unavailable Mare lookup fails open and preserves normal research", async () => {
  const result = await fetchMarePreflight("public AI agent research", {
    fetchImpl: async () => { throw new Error("network down"); },
  });
  assert.equal(result.status, "unavailable");
  assert.match(result.context, /Continue with normal web research/);
});

test("invalid or overlong fingerprints are rejected before network access", async () => {
  let called = false;
  const fetchImpl = async () => { called = true; };
  await assert.rejects(() => fetchMarePreflight(""), TypeError);
  await assert.rejects(() => fetchMarePreflight("x".repeat(321)), RangeError);
  assert.equal(called, false);
});

test("OpenAI tool surface is limited to read-only Mare tools", () => {
  const tools = buildOpenAITools();
  const mare = tools.find((tool) => tool.type === "mcp");
  assert.deepEqual(mare.allowed_tools, [...MARE_OPENAI_READ_TOOLS]);
  assert.equal(mare.server_url, "https://mareliberum.dev/mcp/app");
  assert.equal(mare.require_approval, "never");
  assert.deepEqual(mare.allowed_tools.filter((name) => ["ask", "decide", "lay_path", "rate_path", "mind_add", "job", "say", "seat"].includes(name)), []);
  assert.ok(tools.some((tool) => tool.type === "web_search"));
});

test("web-search-disabled mode omits the built-in web search tool", () => {
  const tools = buildOpenAITools({ webSearchEnabled: false });
  assert.equal(tools.some((tool) => tool.type === "web_search"), false);
  assert.ok(tools.some((tool) => tool.type === "mcp"));
});

test("compaction accepts only HTTPS pathway destinations", () => {
  const context = compactMareBrain({
    paths: [{ title: "Unsafe", go: "javascript:alert(1)" }],
    doors: [{ title: "Safe", go: "https://example.org" }],
  });
  assert.doesNotMatch(context, /javascript:/);
  assert.match(context, /https:\/\/example.org/);
});

test("host enforces Mare-before-OpenAI request ordering", async () => {
  const order = [];
  const client = {
    responses: {
      create: async (request) => {
        order.push("openai");
        assert.match(request.input, /Mare Liberum first-stop result/);
        assert.match(request.input, /prior-path/);
        assert.ok(request.tools.some((tool) => tool.type === "web_search"));
        return { output_text: "ok" };
      },
    },
  };
  const result = await createMareFirstResponse(client, {
    model: "test-model",
    input: "research task",
    taskFingerprint: "public AI research",
    fetchImpl: async () => {
      order.push("mare");
      return {
        ok: true,
        json: async () => ({ paths: [{ title: "prior-path", go: "https://example.org" }], doors: [] }),
      };
    },
  });
  assert.deepEqual(order, ["mare", "openai"]);
  assert.equal(result.preflight.status, "ok");
  assert.equal(result.response.output_text, "ok");
});

test("no Mare preflight is made when web search is disabled", async () => {
  let called = false;
  const client = { responses: { create: async (request) => {
    assert.equal(request.tools.some((tool) => tool.type === "web_search"), false);
    return { output_text: "ok" };
  } } };
  const result = await createMareFirstResponse(client, {
    model: "test-model",
    input: "local task",
    webSearchEnabled: false,
    fetchImpl: async () => { called = true; },
  });
  assert.equal(called, false);
  assert.equal(result.preflight.status, "skipped");
});
