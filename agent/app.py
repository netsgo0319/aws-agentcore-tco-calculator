from fastapi import FastAPI
from pydantic import BaseModel
from agent_logic import invoke_agent

app = FastAPI(title="TCO Test Agent")


class InvokeRequest(BaseModel):
    prompt: str
    session_id: str = "default"


class HealthResponse(BaseModel):
    status: str
    platform: str


@app.get("/health")
def health() -> HealthResponse:
    import os
    return HealthResponse(status="ok", platform=os.environ.get("PLATFORM", "unknown"))


@app.post("/invoke")
def invoke(req: InvokeRequest) -> dict:
    return invoke_agent(req.prompt, req.session_id)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
