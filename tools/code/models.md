## ai-openai-stream | openai | Stream an answer with the OpenAI Python SDK
must: stream/streaming openai/chat/gpt
also: a chat completion with the openai python sdk response responses api completions answer
src: https://developers.openai.com/api/docs/guides/streaming-responses | stream
says: stream=True gives pieces as they come; the first form is the Responses API, the second Chat Completions.
```python
from openai import OpenAI

client = OpenAI()                         # reads OPENAI_API_KEY
MODEL = "<model>"

for event in client.responses.create(model=MODEL, input="Say hello", stream=True):
    if event.type == "response.output_text.delta":
        print(event.delta, end="", flush=True)

for chunk in client.chat.completions.create(model=MODEL, messages=[{"role": "user", "content": "Say hello"}], stream=True):
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
```
models: 1
test: import io, contextlib; b = io.StringIO()
with contextlib.redirect_stdout(b): exec(open("snippet.py").read())
assert b.getvalue() == "HelloHello", b.getvalue()

## ai-openai-structured | openai | Get structured output from the OpenAI API
must: structured/schema/json openai/gpt
also: use outputs output with the openai api python sdk get response format a pydantic return
src: https://developers.openai.com/api/docs/guides/structured-outputs | text_format
says: A Pydantic class is the schema; output_parsed is an object of that class, or None after a refusal.
```python
from openai import OpenAI
from pydantic import BaseModel

class Event(BaseModel):
    name: str
    date: str

client = OpenAI()
r = client.responses.parse(model="<model>", input="Dinner with Ada on 3 May 2027", text_format=Event)
event = r.output_parsed
```
models: 1
test: SNIPPET
assert event == Event(name="Dinner", date="2027-05-03")

## ai-anthropic-tools | anthropic | Give Claude a tool with the Anthropic Python SDK
must: tool/tools/function anthropic/claude
also: call use a with the anthropic python sdk calling api give define
src: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | input_schema
says: The model only asks for the call; you run it and send the result back under its id.
```python
import anthropic

client = anthropic.Anthropic()
schema = {"type": "object", "properties": {"city": {"type": "string"}}, "required": ["city"]}
tools = [{"name": "get_weather", "description": "Weather now", "input_schema": schema}]
messages = [{"role": "user", "content": "Weather in Cologne?"}]
ask = lambda: client.messages.create(model="<model>", max_tokens=1024, tools=tools, messages=messages)

while (r := ask()).stop_reason == "tool_use":
    done = [{"type": "tool_result", "tool_use_id": b.id, "content": get_weather(**b.input)}
            for b in r.content if b.type == "tool_use"]
    messages += [{"role": "assistant", "content": r.content}, {"role": "user", "content": done}]
print(r.content[0].text)
```
models: 1
test: def get_weather(city): return f"{city}: 4 C"
SNIPPET
assert r.content[0].text == "It is 4 C."

## ai-anthropic-stream | anthropic | Stream an answer with the Anthropic Python SDK
must: stream/streaming anthropic/claude
also: a response message messages with the anthropic python sdk api answer
src: https://platform.claude.com/docs/en/build-with-claude/streaming | text_stream
says: text_stream gives the text alone; get_final_message has the whole answer with its token count.
```python
import anthropic

client = anthropic.Anthropic()
with client.messages.stream(model="<model>", max_tokens=1024,
                            messages=[{"role": "user", "content": "Say hello"}]) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
    final = stream.get_final_message()
```
models: 1
test: SNIPPET
assert final.content[0].text == "Hello"

## ai-mcp-server | mcp | Write an MCP server in Python
must: mcp server python/write/build/create/make
also: write build create a an in python simple own with tool the model context protocol fastmcp
src: https://modelcontextprotocol.io/docs/develop/build-server | mcp
says: The types and the first line of the text become the schema and the description a model reads.
```python
# pip install mcp
from mcp.server.mcpserver import MCPServer

mcp = MCPServer("prices")

@mcp.tool()
def add_tax(net: float, percent: float = 19) -> float:
    """The price with tax, for a net price."""
    return round(net * (1 + percent / 100), 2)

if __name__ == "__main__":
    mcp.run()                              # over stdio; for a server on the web: mcp.run(transport="streamable-http")
```
test: import asyncio, sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
async def go():
    async with stdio_client(StdioServerParameters(command=sys.executable, args=["snippet.py"])) as (r, w):
        async with ClientSession(r, w) as s:
            await s.initialize(); assert [t.name for t in (await s.list_tools()).tools] == ["add_tax"]
            out = await s.call_tool("add_tax", {"net": 100}); assert "119" in str(out)
asyncio.run(go())
