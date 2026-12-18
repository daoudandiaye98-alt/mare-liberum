"""Mare Sonar for the OpenAI Agents SDK (openai-agents): three function tools. Put sonar.py beside this file. MIT.

    from agents import Agent, Runner
    from agents_sonar import sonar_tools
    agent = Agent(name="Researcher", instructions="Ask sonar once before you choose a tool.", tools=sonar_tools())
"""
import asyncio

from agents import FunctionTool

import sonar as _s


def sonar_tools():
    def make(t):
        async def call(_ctx, args):
            return await asyncio.to_thread(_s.run_tool, t["name"], args)
        return FunctionTool(name=t["name"], description=t["description"], params_json_schema=t["parameters"], on_invoke_tool=call, strict_json_schema=True)
    return [make(t) for t in _s.TOOLS]
