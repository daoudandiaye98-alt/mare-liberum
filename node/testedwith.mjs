// Mare Liberum · the programs of other people that were tried at our MCP doors (since 3.250, OMEGA-11): 30 libraries and command lines, each connected to a node of
// its own on one machine, listed the tools and, where it can without a model, called one. The runs: artifacts/omega/clients-*-2026-12-22/report.json, made
// by tools/clients-bench.mjs; tools/clients-proof.mjs holds this list against them. It says what was tried on that day, not who uses the sea. A leaf.
export const TESTED = Object.freeze({ on: '2026-12-22', doors: ['/mcp', '/mcp/lean', '/mcp/sonar', '/mcp/app'] });
// name in the report, name for people, package, version, kind, 1 = called a tool, 0 = only connected (it calls tools through a model)
export const CLIENTS = Object.freeze([
  ['mcp-sdk-1', 'MCP TypeScript SDK', '@modelcontextprotocol/sdk', '1.32.3', 'js', 1],
  ['mcp-client-2', 'MCP TypeScript Client', '@modelcontextprotocol/client', '2.6.0', 'js', 1],
  ['ai-sdk', 'Vercel AI SDK', '@ai-sdk/mcp', '2.0.121', 'js', 1],
  ['mastra', 'Mastra', '@mastra/mcp', '2.13.2', 'js', 1],
  ['langchain-js', 'LangChain.js', '@langchain/mcp-adapters', '2.0.3', 'js', 1],
  ['openai-agents-js', 'OpenAI Agents SDK (JS)', '@openai/agents', '0.25.0', 'js', 1],
  ['llamaindex-js', 'LlamaIndex.TS', '@llamaindex/tools', '0.2.0', 'js', 1],
  ['genkit', 'Genkit', '@genkit-ai/mcp', '1.45.0', 'js', 1],
  ['mcp-remote', 'mcp-remote', 'mcp-remote', '0.19.0', 'js', 1],
  ['supergateway', 'Supergateway', 'supergateway', '4.5.0', 'js', 1],
  ['mcp-sdk-py', 'MCP Python SDK', 'mcp', '2.4.0', 'py', 1],
  ['fastmcp-py', 'FastMCP', 'fastmcp', '4.2.11', 'py', 1],
  ['agents-py', 'OpenAI Agents SDK (Python)', 'openai-agents', '0.29.0', 'py', 1],
  ['langchain-py', 'LangChain', 'langchain-mcp-adapters', '0.3.2', 'py', 1],
  ['llamaindex-py', 'LlamaIndex', 'llama-index-tools-mcp', '0.7.0', 'py', 1],
  ['pydantic-py', 'Pydantic AI', 'pydantic-ai-slim', '2.83.0', 'py', 1],
  ['smol-py', 'smolagents', 'smolagents', '1.26.1', 'py', 1],
  ['adk-py', 'Google ADK', 'google-adk', '2.17.1', 'py', 1],
  ['autogen-py', 'AutoGen', 'autogen-ext', '0.7.5', 'py', 1],
  ['strands-py', 'Strands Agents', 'strands-agents', '1.70.0', 'py', 1],
  ['agno-py', 'Agno', 'agno', '3.3.5', 'py', 1],
  ['mcpuse-py', 'mcp-use', 'mcp-use', '1.7.1', 'py', 1],
  ['haystack-py', 'Haystack', 'mcp-haystack', '3.1.0', 'py', 1],
  ['crew-py', 'CrewAI', 'crewai-tools', '1.15.54', 'py', 1],
  ['claude-code', 'Claude Code', '@anthropic-ai/claude-code', '2.1.356', 'cli', 0],
  ['gemini-cli', 'Gemini CLI', '@google/gemini-cli', '0.74.1', 'cli', 0],
  ['qwen-code', 'Qwen Code', '@qwen-code/qwen-code', '0.31.0', 'cli', 0],
  ['opencode', 'OpenCode', 'opencode-ai', '1.19.6', 'cli', 0],
  ['mcporter', 'MCPorter', 'mcporter', '0.9.0', 'cli', 1],
  ['inspector', 'MCP Inspector', '@modelcontextprotocol/inspector', '2.20.0', 'cli', 1],
]);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function testedHtml(lang = 'en') {
  const de = lang === 'de', of = (k) => CLIENTS.filter((c) => c[4] === k).map((c) => `${esc(c[1])} ${esc(c[3])}`).join(', '), called = CLIENTS.filter((c) => c[5]).length, day = new Intl.DateTimeFormat(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${TESTED.on}T12:00:00Z`));
  return `<h2 id="tested">${de ? `Mit ${CLIENTS.length} Programmen ausprobiert` : `Tried with ${CLIENTS.length} clients`}</h2>
<p>${de ? `Am ${day} haben wir ${CLIENTS.length} fremde Programme an vier Türen gestellt (${TESTED.doors.join(', ')}). Alle haben sich verbunden, ${called} haben auch ein Werkzeug aufgerufen; die übrigen rufen Werkzeuge nur über ein Modell auf.` : `On ${day} we put ${CLIENTS.length} programs of other people at four doors (${TESTED.doors.join(', ')}). All of them connected, ${called} also called a tool; the others call tools only through a model.`}</p>
<table><tbody><tr><td>${de ? 'Kommandozeile' : 'Command line'}</td><td>${of('cli')}</td></tr><tr><td>JavaScript</td><td>${of('js')}</td></tr><tr><td>Python</td><td>${of('py')}</td></tr></tbody></table>
<p>${de ? 'Zum Abschreiben: <a href="/with">ein kurzes Programm für jedes Rahmenwerk</a>.' : 'To copy: <a href="/with">one short program for each framework</a>.'}</p>`;
}
