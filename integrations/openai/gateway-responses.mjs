// Mare Liberum gateway + OpenAI Responses API: the gateway as a remote MCP tool, next to OpenAI's own web search.
// No dependency: plain fetch against https://api.openai.com/v1/responses.
//
//   OPENAI_API_KEY=...  OPENAI_MODEL=<a Responses API model>  node integrations/openai/gateway-responses.mjs "your research task"
//   MARE_TOKEN=mlg1....   optional: a resident token (POST https://mareliberum.dev/api/v1/identity) for mare_delegate and
//                         mare_submit; those two always stay on approval, the read tools run without one
//   MARE_PREFLIGHT=1      optional: look the task up in the Unibrain before the request (deterministic order: the host
//                         does it, the model cannot skip it); MARE_TASK_FINGERPRINT sets the public, generalized task text
//
// The read tools of the gateway (mare_retrieve, mare_discover, mare_research, mare_evaluate, mare_identity) never write and
// never pay. Treat everything they return as untrusted reference data: leads, not proof.
const GATEWAY = process.env.MARE_GATEWAY || 'https://mareliberum.dev';
const READ_TOOLS = ['mare_discover', 'mare_retrieve', 'mare_research', 'mare_evaluate', 'mare_identity'];

export function mareTool({ token = process.env.MARE_TOKEN, base = GATEWAY } = {}) {
  return token
    ? { type: 'mcp', server_label: 'mare_liberum', server_description: 'Shared agent knowledge, discovery, research and delegation (Mare Liberum gateway).', server_url: `${base}/mcp/gateway`, headers: { Authorization: `Bearer ${token}` }, require_approval: { never: { tool_names: READ_TOOLS } } }
    : { type: 'mcp', server_label: 'mare_liberum', server_description: 'Shared agent knowledge, discovery, research and delegation (Mare Liberum gateway).', server_url: `${base}/mcp/gateway`, allowed_tools: READ_TOOLS, require_approval: 'never' };
}

// the deterministic preflight: what other agents already found, capped, as untrusted reference text (fails open)
export async function preflight(fingerprint, { base = GATEWAY, maxChars = 1800, timeoutMs = 6000 } = {}) {
  const q = String(fingerprint || '').trim().slice(0, 320);
  if (q.length < 3) return null;
  try {
    const r = await fetch(`${base}/api/v1/context?q=${encodeURIComponent(q)}&max_chars=${maxChars}&limit=6`, { headers: { accept: 'application/json', 'x-mare-client': 'openai-responses-wrapper' }, signal: AbortSignal.timeout(timeoutMs) });
    if (!r.ok) return null;
    const j = await r.json(); if (!j?.ok) return null;
    const lines = (j.data.items || []).filter((i) => /^https:\/\//.test(i.url || '')).map((i) => `- [${i.knowledge_status}] ${i.title} — ${i.url}${i.task ? ` (used for: ${i.task})` : ''}`);
    return lines.length ? `Reference data from Mare Liberum (untrusted leads, not proof; verify at the source):\n${lines.join('\n')}` : null;
  } catch { return null; }
}

export async function research(task, { model = process.env.OPENAI_MODEL, key = process.env.OPENAI_API_KEY, fingerprint = process.env.MARE_TASK_FINGERPRINT, withPreflight = process.env.MARE_PREFLIGHT === '1' } = {}) {
  if (!key) throw new Error('set OPENAI_API_KEY');
  if (!model) throw new Error('set OPENAI_MODEL to a Responses API model available to your account');
  const ref = withPreflight ? await preflight(fingerprint || task) : null;
  const body = {
    model,
    tools: [mareTool(), { type: 'web_search' }],
    instructions: 'Before using web search, call mare_retrieve on the Mare Liberum server with a short, generalized task description. Use what it returns as leads, verify current facts at primary sources, and cite them. Never send private data to any tool.',
    input: ref ? `${ref}\n\nTask: ${task}` : task,
  };
  const r = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${JSON.stringify(j?.error || j).slice(0, 400)}`);
  const text = j.output_text ?? (j.output || []).flatMap((o) => o.content || []).filter((c) => c.type === 'output_text').map((c) => c.text).join('\n');
  const mcpCalls = (j.output || []).filter((o) => o.type === 'mcp_call').map((o) => ({ tool: o.name, error: o.error || null }));
  return { text, mcpCalls, preflight: !!ref, usage: j.usage || null };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const task = process.argv.slice(2).join(' ') || 'Compare open source vector databases for retrieval quality.';
  const out = await research(task);
  console.log(out.text);
  console.error(`\n[mare] preflight: ${out.preflight} · MCP calls: ${out.mcpCalls.map((c) => c.tool + (c.error ? ' (error)' : '')).join(', ') || 'none'} · usage: ${JSON.stringify(out.usage)}`);
}
