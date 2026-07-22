# Graph Report - Synapse  (2026-07-22)

## Corpus Check
- 27 files · ~30,765 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 140 nodes · 164 edges · 17 communities (15 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2501d85f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- main.py
- graph.py
- dependencies
- App.tsx
- TaskRecord
- SynapseLoadTestUser
- Dashboard.tsx
- vercel.json
- mock_llm_calls
- k6_loadtest.js
- demoScenarios.js
- Visual Assets
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `AgentState` - 10 edges
2. `call_llm()` - 7 edges
3. `TaskRecord` - 7 edges
4. `Synapse: Multi-Agent Coordination Framework` - 6 edges
5. `_transcript()` - 5 edges
6. `create_task()` - 4 edges
7. `update_task_status()` - 4 edges
8. `get_tasks_cursor_paginated()` - 4 edges
9. `coder_agent()` - 4 edges
10. `reviewer_agent()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `update_task_status()` --indirect_call--> `TaskRecord`  [INFERRED]
  backend/app/crud.py → backend/app/models.py
- `get_tasks_cursor_paginated()` --indirect_call--> `TaskRecord`  [INFERRED]
  backend/app/crud.py → backend/app/models.py
- `create_task()` --references--> `TaskRecord`  [EXTRACTED]
  backend/app/crud.py → backend/app/models.py
- `planner_agent()` --calls--> `call_llm()`  [EXTRACTED]
  backend/app/graph.py → backend/app/llm.py
- `coder_agent()` --calls--> `call_llm()`  [EXTRACTED]
  backend/app/graph.py → backend/app/llm.py

## Import Cycles
- None detected.

## Communities (17 total, 2 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.13
Nodes (14): devDependencies, autoprefixer, postcss, tailwindcss, vite, @vitejs/plugin-react, name, private (+6 more)

### Community 1 - "main.py"
Cohesion: 0.11
Nodes (18): get_db(), AsyncSession, get_task_status(), list_tasks(), AsyncSession, Event-Driven Endpoint: Accepts a heavy LangGraph task and returns a 202 Accepted, Keyset/cursor-paginated task listing for the dashboard's data grid., Polling endpoint for the frontend to check task status.     In a full production (+10 more)

### Community 2 - "graph.py"
Cohesion: 0.30
Nodes (13): AgentState, check_code_validity(), check_human_feedback(), coder_agent(), deployer_agent(), human_approval(), planner_agent(), reviewer_agent() (+5 more)

### Community 3 - "dependencies"
Cohesion: 0.17
Nodes (11): dependencies, framer-motion, lucide-react, react, react-dom, react-router-dom, @tanstack/react-query, @tanstack/react-virtual (+3 more)

### Community 4 - "App.tsx"
Cohesion: 0.60
Nodes (3): OrchestrationPanel(), LogEntry, useOrchestrationStream()

### Community 5 - "TaskRecord"
Cohesion: 0.31
Nodes (9): Any, create_task(), get_tasks_cursor_paginated(), AsyncSession, Retrieves tasks using efficient Keyset / Cursor-based pagination.     Queries WH, update_task_status(), Stores the metadata and state of an ongoing or completed LangGraph execution., TaskRecord (+1 more)

### Community 6 - "SynapseLoadTestUser"
Cohesion: 0.29
Nodes (4): Simulates the frontend polling for task completion., Simulates a user submitting a heavy task payload.         Since it's an asynchro, SynapseLoadTestUser, HttpUser

### Community 7 - "Dashboard.tsx"
Cohesion: 0.22
Nodes (8): 2. View the Live Dashboard, Business ROI, How to Run, Synapse: Multi-Agent Coordination Framework, Tech Stack, The Architecture, The Problem, The Synapse Solution

### Community 8 - "vercel.json"
Cohesion: 0.25
Nodes (7): name, private, scripts, build, install, vercel-build, workspaces

### Community 11 - "demoScenarios.js"
Cohesion: 0.14
Nodes (9): Dashboard(), queryClient, TriggerResponse, Sidebar(), InfiniteTasks, StatsBar(), TaskPage, TaskRow (+1 more)

### Community 14 - "Visual Assets"
Cohesion: 0.50
Nodes (3): Architecture Diagram (Mermaid.js), Hero Image Prompt (Midjourney / DALL-E 3), Visual Assets

### Community 15 - "vercel.json"
Cohesion: 0.33
Nodes (5): buildCommand, framework, installCommand, outputDirectory, rewrites

## Knowledge Gaps
- **45 isolated node(s):** `options`, `name`, `private`, `version`, `type` (+40 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.153) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `TaskRecord` (e.g. with `get_tasks_cursor_paginated()` and `update_task_status()`) actually correct?**
  _`TaskRecord` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Retrieves tasks using efficient Keyset / Cursor-based pagination.     Queries WH`, `Event-Driven Endpoint: Accepts a heavy LangGraph task and returns a 202 Accepted`, `Keyset/cursor-paginated task listing for the dashboard's data grid.` to the rest of the system?**
  _55 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.11255411255411256 - nodes in this community are weakly interconnected._
- **Should `demoScenarios.js` be split into smaller, more focused modules?**
  _Cohesion score 0.13725490196078433 - nodes in this community are weakly interconnected._