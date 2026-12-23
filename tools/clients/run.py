# Mare Liberum · one Python client of MCP against a door (since 3.250): connects as its own library does it, lists the tools, calls one.
# tools/clients-bench.mjs runs it with the Python of the room the library stands in: python run.py <client> <url> [tool] [arguments as JSON]. It prints one line of JSON.
import asyncio, json, sys, time, traceback, re
from importlib.metadata import version

name, url = sys.argv[1], sys.argv[2]
TOOL = sys.argv[3] if len(sys.argv) > 3 else "search"
ARGS = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {"query": "currency exchange rate"}


def text(r):
    try:
        return r if isinstance(r, str) else json.dumps(r, default=lambda o: getattr(o, "model_dump", lambda: str(o))())
    except Exception:
        return str(r)


def told(pkg, tools, r, **more):
    s = text(r)
    bad = getattr(r, "isError", False) or getattr(r, "is_error", False)
    return {"version": version(pkg), "tools": tools, "ok": bool(re.search(r"exchange", s, re.I)) and not bad, "size": len(s), **more}


async def mcpsdk():
    from mcp import ClientSession
    try:
        from mcp.client.streamable_http import streamable_http_client as open_http
    except ImportError:
        from mcp.client.streamable_http import streamablehttp_client as open_http
    async with open_http(url) as io:
        async with ClientSession(io[0], io[1]) as s:
            i = await s.initialize()
            t = await s.list_tools()
            r = await s.call_tool(TOOL, ARGS)
            return told("mcp", len(t.tools), r, protocol=getattr(i, "protocolVersion", None) or getattr(i, "protocol_version", None))


async def fastmcp():
    from fastmcp import Client
    async with Client(url) as c:
        t = await c.list_tools()
        r = await c.call_tool(TOOL, ARGS)
        return told("fastmcp", len(t), getattr(r, "content", r))


async def agents():
    from agents.mcp import MCPServerStreamableHttp
    async with MCPServerStreamableHttp(params={"url": url}, name="mare") as s:
        t = await s.list_tools()
        r = await s.call_tool(TOOL, ARGS)
        return told("openai-agents", len(t), r)


async def langchain():
    from langchain_mcp_adapters.client import MultiServerMCPClient
    c = MultiServerMCPClient({"mare": {"url": url, "transport": "streamable_http"}})
    t = await c.get_tools()
    r = await next(x for x in t if x.name == TOOL).ainvoke(ARGS)
    return told("langchain-mcp-adapters", len(t), r)


async def llamaindex():
    from llama_index.tools.mcp import BasicMCPClient, McpToolSpec
    t = await McpToolSpec(client=BasicMCPClient(url)).to_tool_list_async()
    r = await next(x for x in t if x.metadata.name == TOOL).acall(**ARGS)
    return told("llama-index-tools-mcp", len(t), str(r))


async def pydantic():
    try:
        from pydantic_ai.mcp import MCPServerStreamableHTTP as S
        s = S(url)
        async with s:
            t = await s.list_tools()
            r = await s.direct_call_tool(TOOL, ARGS)
            return told("pydantic-ai-slim", len(t), r)
    except (ImportError, AttributeError):
        from pydantic_ai.mcp import MCPToolset
        s = MCPToolset(url)
        async with s:
            t = await s.list_tools()
            r = await s.direct_call_tool(TOOL, ARGS)
            return told("pydantic-ai-slim", len(t), r)


def smol():
    from smolagents import ToolCollection
    with ToolCollection.from_mcp({"url": url, "transport": "streamable-http"}, trust_remote_code=True, structured_output=False) as c:
        r = next(x for x in c.tools if x.name == TOOL)(**ARGS)
        return told("smolagents", len(c.tools), r)


async def adk():
    from google.adk.tools.mcp_tool.mcp_toolset import McpToolset
    from google.adk.tools.mcp_tool.mcp_session_manager import StreamableHTTPConnectionParams
    s = McpToolset(connection_params=StreamableHTTPConnectionParams(url=url))
    t = await s.get_tools()
    k = next(x for x in t if x.name == TOOL)
    ses = await k._mcp_session_manager.create_session()
    r = await ses.call_tool(TOOL, ARGS)
    await s.close()
    return told("google-adk", len(t), r)


async def autogen():
    from autogen_core import CancellationToken
    from autogen_ext.tools.mcp import StreamableHttpServerParams, mcp_server_tools
    t = await mcp_server_tools(StreamableHttpServerParams(url=url))
    r = await next(x for x in t if x.name == TOOL).run_json(ARGS, CancellationToken())
    return told("autogen-ext", len(t), r)


def strands():
    try:
        from mcp.client.streamable_http import streamable_http_client as streamablehttp_client
    except ImportError:
        from mcp.client.streamable_http import streamablehttp_client
    from strands.tools.mcp import MCPClient
    c = MCPClient(lambda: streamablehttp_client(url))
    with c:
        t = c.list_tools_sync()
        r = c.call_tool_sync(tool_use_id="1", name=TOOL, arguments=ARGS)
        return told("strands-agents", len(t), r)


async def agno():
    from agno.tools.mcp import MCPTools
    async with MCPTools(url=url, transport="streamable-http") as m:
        r = await m.session.call_tool(TOOL, ARGS)
        return told("agno", len(m.functions), r)


async def mcpuse():
    from mcp_use import MCPClient
    c = MCPClient.from_dict({"mcpServers": {"mare": {"url": url}}}) if hasattr(MCPClient, "from_dict") else MCPClient({"mcpServers": {"mare": {"url": url}}})
    s = await c.create_session("mare")
    t = await s.list_tools()
    r = await s.call_tool(TOOL, ARGS)
    await c.close_all_sessions()
    return told("mcp-use", len(t), r)


def haystack():
    from haystack_integrations.tools.mcp import MCPToolset, StreamableHttpServerInfo
    t = MCPToolset(server_info=StreamableHttpServerInfo(url=url))
    if hasattr(t, "warm_up"):
        t.warm_up()
    r = next(x for x in t if x.name == TOOL).invoke(**ARGS)
    n = len(list(t))
    return told("mcp-haystack", n, r)


def crew():
    from crewai_tools import MCPServerAdapter
    with MCPServerAdapter({"url": url, "transport": "streamable-http"}) as t:
        r = next(x for x in t if x.name == TOOL).run(**ARGS)
        return told("crewai-tools", len(t), r)


t0 = time.time()
try:
    f = globals()[name]
    out = asyncio.run(f()) if asyncio.iscoroutinefunction(f) else f()
except BaseException as e:
    out = {"ok": False, "error": "".join(traceback.format_exception(e))[-900:]}
print("\n@@" + json.dumps({"client": name + "-py" if not name.endswith("sdk") else "mcp-sdk-py", "ms": round((time.time() - t0) * 1000), **out}), flush=True)
import os
os._exit(0)
