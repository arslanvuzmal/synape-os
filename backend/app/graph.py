from typing import TypedDict, Annotated, Sequence, Literal
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage
from langgraph.graph import StateGraph, END
import operator

from .llm import call_llm

# 1. Define the LangGraph State Schema
class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], operator.add]
    current_step: str
    agent_state: dict
    human_feedback: str | None
    code_valid: bool

def _transcript(state: AgentState) -> str:
    return "\n".join(f"{m.type}: {m.content}" for m in state.get("messages", []))

# 2. Define the Agents (real LLM calls via NVIDIA-hosted DeepSeek)
def planner_agent(state: AgentState) -> dict:
    task_description = state.get("agent_state", {}).get("task_description", "")
    print("[PLANNER] Breaking down task...")
    plan = call_llm(
        system="You are the planning agent in a multi-agent software team. "
               "Break the user's task into a short, numbered implementation plan.",
        user=task_description,
    )
    return {"current_step": "planning", "messages": [AIMessage(content=plan)]}

def coder_agent(state: AgentState) -> dict:
    print("[CODER] Generating code...")
    code = call_llm(
        system="You are the coding agent in a multi-agent software team. "
               "Given the plan and any prior review feedback below, write the code. "
               "Respond with the code only.",
        user=_transcript(state),
    )
    return {"current_step": "coding", "messages": [AIMessage(content=code)]}

def reviewer_agent(state: AgentState) -> dict:
    print("[REVIEWER] Analyzing generated code...")
    verdict = call_llm(
        system="You are the reviewer agent in a multi-agent software team. "
               "Review the most recent code below against the plan. "
               "Respond with 'VALID' on the first line if it's correct and ready to ship, "
               "or 'INVALID' on the first line followed by the specific bug to fix.",
        user=_transcript(state),
    )
    code_valid = verdict.strip().upper().startswith("VALID")
    print(f"[REVIEWER] Verdict: {'approved' if code_valid else 'sent back to Coder'}")
    return {"current_step": "reviewing", "code_valid": code_valid, "messages": [AIMessage(content=verdict)]}

def human_approval(state: AgentState) -> dict:
    # This node acts as an interrupt/checkpoint for the Human-in-the-loop
    print("[SYSTEM] Waiting for human approval...")
    return {"current_step": "awaiting_approval"}

def deployer_agent(state: AgentState) -> dict:
    print("[DEPLOYER] Finalizing...")
    summary = call_llm(
        system="You are the deployment agent in a multi-agent software team. "
               "Write a one-sentence deployment summary of the work below.",
        user=_transcript(state),
    )
    return {"current_step": "deploying", "messages": [AIMessage(content=summary)]}

# 3. Routing Logic (Conditional Edges)
def check_code_validity(state: AgentState) -> Literal["coder_agent", "human_approval"]:
    if state.get("code_valid"):
        return "human_approval"
    return "coder_agent"

def check_human_feedback(state: AgentState) -> Literal["deployer_agent", "coder_agent"]:
    if state.get("human_feedback") == "approve":
        return "deployer_agent"
    return "coder_agent"

# Build the Graph
workflow = StateGraph(AgentState)

# Add nodes
workflow.add_node("planner_agent", planner_agent)
workflow.add_node("coder_agent", coder_agent)
workflow.add_node("reviewer_agent", reviewer_agent)
workflow.add_node("human_approval", human_approval)
workflow.add_node("deployer_agent", deployer_agent)

# Add edges
workflow.set_entry_point("planner_agent")
workflow.add_edge("planner_agent", "coder_agent")
workflow.add_edge("coder_agent", "reviewer_agent")

# Reviewer to Coder or Human
workflow.add_conditional_edges(
    "reviewer_agent",
    check_code_validity,
    {
        "coder_agent": "coder_agent",
        "human_approval": "human_approval"
    }
)

# Human to Deployer or back to Coder
workflow.add_conditional_edges(
    "human_approval",
    check_human_feedback,
    {
        "deployer_agent": "deployer_agent",
        "coder_agent": "coder_agent"
    }
)

workflow.add_edge("deployer_agent", END)

# Compile graph with memory checkpointing for HITL
# In production, use RedisSaver or similar checkpointer
app = workflow.compile()
