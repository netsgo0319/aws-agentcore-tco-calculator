import json
import time
import boto3

bedrock = boto3.client("bedrock-runtime", region_name="ap-northeast-2")

MODEL_ID = "anthropic.claude-sonnet-4-6"

TOOLS = [
    {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "input_schema": {
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "City name"}
            },
            "required": ["city"],
        },
    },
    {
        "name": "search_knowledge",
        "description": "Search internal knowledge base",
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Search query"}
            },
            "required": ["query"],
        },
    },
    {
        "name": "calculate",
        "description": "Perform a math calculation",
        "input_schema": {
            "type": "object",
            "properties": {
                "expression": {"type": "string", "description": "Math expression"}
            },
            "required": ["expression"],
        },
    },
]


def handle_tool_call(name: str, input_data: dict) -> str:
    """Simulate tool execution with realistic latency."""
    time.sleep(0.1)  # Simulate I/O
    if name == "get_weather":
        return json.dumps({"city": input_data["city"], "temp": 22, "condition": "sunny"})
    elif name == "search_knowledge":
        return json.dumps({"results": [{"title": "Doc 1", "snippet": f"Info about {input_data['query']}"}]})
    elif name == "calculate":
        try:
            result = eval(input_data["expression"], {"__builtins__": {}})
            return json.dumps({"result": result})
        except Exception:
            return json.dumps({"error": "Invalid expression"})
    return json.dumps({"error": "Unknown tool"})


def invoke_agent(prompt: str, session_id: str = "default") -> dict:
    """Run a multi-turn agent loop with tool use."""
    start = time.time()
    messages = [{"role": "user", "content": [{"text": prompt}]}]
    tool_calls = 0
    turns = 0

    system = [{"text": "You are a helpful assistant. Use tools when needed to answer questions accurately."}]

    while True:
        turns += 1
        response = bedrock.converse(
            modelId=MODEL_ID,
            system=system,
            messages=messages,
            toolConfig={"tools": [{"toolSpec": t} for t in TOOLS]},
        )

        output = response["output"]["message"]
        messages.append(output)
        stop = response["stopReason"]

        if stop == "tool_use":
            tool_results = []
            for block in output["content"]:
                if "toolUse" in block:
                    tool_calls += 1
                    result = handle_tool_call(
                        block["toolUse"]["name"],
                        block["toolUse"]["input"],
                    )
                    tool_results.append(
                        {
                            "toolResult": {
                                "toolUseId": block["toolUse"]["toolUseId"],
                                "content": [{"text": result}],
                            }
                        }
                    )
            messages.append({"role": "user", "content": tool_results})
        else:
            break

        if turns > 5:
            break

    final_text = ""
    for block in output["content"]:
        if "text" in block:
            final_text += block["text"]

    elapsed = time.time() - start

    return {
        "response": final_text,
        "session_id": session_id,
        "metrics": {
            "latency_ms": round(elapsed * 1000),
            "turns": turns,
            "tool_calls": tool_calls,
        },
    }
