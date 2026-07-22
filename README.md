<div align="center">

<img src="docs/synapse-hero.png" alt="Synapse OS" width="100%" />

# Synapse OS

### Enterprise Multi-Agent AI Orchestration Dashboard

**Stop building fragile chatbots. Deploy autonomous, self-correcting AI workforces.**

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-synape--avuzmal.netlify.app-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://synape-avuzmal.netlify.app)

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=flat-square&logo=fastapi)
![LangGraph](https://img.shields.io/badge/LangGraph-State_Orchestration-orange?style=flat-square)
![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![DeepSeek](https://img.shields.io/badge/DeepSeek-via_NVIDIA_NIM-76B900?style=flat-square&logo=nvidia&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-informational?style=flat-square)

</div>

---

## Live Demo

**[synape-avuzmal.netlify.app](https://synape-avuzmal.netlify.app)**

The live site runs in **Demo Mode** by default (no backend host is deployed yet), which means every feature below — task queue, live orchestration stream, HITL approvals, and the audit vault — is fully interactive against realistic seeded data, so you can explore the entire product end-to-end.

## The Problem

Single-agent LLM wrappers fail at complex enterprise tasks. They hallucinate, lose context over long executions, and require constant manual babysitting. Traditional pipelines break the moment an API changes or an edge case occurs, leaving engineering teams to clean up the mess — with no audit trail and no safety gate before changes ship.

## The Synapse Solution

Synapse OS is an enterprise-grade multi-agent orchestration framework built on **LangGraph**. Instead of one massive prompt, it runs a specialized workforce of agents — `Planner → Coder → Reviewer → Human-in-the-Loop → Deployer` — that collaborate, critique, and self-correct *before* anything reaches production. A mandatory Human-in-the-Loop checkpoint gates every dangerous action (`execute_sql`, `send_email`, etc.) behind an explicit human approval.

### Orchestration Graph

```mermaid
graph TD
    classDef planner fill:#e0af68,stroke:#1a1b26,stroke-width:2px,color:#1a1b26;
    classDef coder fill:#7dcfff,stroke:#1a1b26,stroke-width:2px,color:#1a1b26;
    classDef reviewer fill:#f7768e,stroke:#1a1b26,stroke-width:2px,color:#1a1b26;
    classDef system fill:#bb9af7,stroke:#1a1b26,stroke-width:2px,color:#1a1b26;
    classDef deployer fill:#9ece6a,stroke:#1a1b26,stroke-width:2px,color:#1a1b26;

    Start((Start)) --> P[Planner Agent]:::planner
    P --> C[Coder Agent]:::coder
    C --> R[Reviewer Agent]:::reviewer
    R -- Code Invalid, bug found --> C
    R -- Code Valid --> H[Human-in-the-Loop Checkpoint]:::system
    H -- Denied --> C
    H -- Approved --> D[Deployer Agent]:::deployer
    D --> End((End))
```

## Features

| Feature | Description |
|---|---|
| **Orchestration Studio** | Live, read-only topology view of the running LangGraph — mirrors the actual agent graph, node-by-node, with real-time status badges. |
| **Execution Vault** | Full audit-log archive of every run: reasoning, tool calls (request/response), token usage, and latency per step — searchable and paginated. |
| **HITL Checkpoints** | Dangerous tool calls (`execute_sql`, `send_email`) pause the graph and require an explicit human **Approve** / **Deny** before continuing. |
| **Real LLM Backend** | All five agent nodes call a real model — DeepSeek, served through NVIDIA's OpenAI-compatible inference API — no hardcoded/mocked responses. |
| **Demo Mode** | When no backend is reachable, the dashboard seamlessly falls back to realistic seeded data across every panel, clearly labeled, so the full product story is demoable at any time. |
| **Bloomberg Terminal UI** | High-density, monochrome, monospace design system built for operators who live in the dashboard all day. |

## Tech Stack

**Backend:** FastAPI · Celery · Redis · PostgreSQL · LangGraph · DeepSeek (via NVIDIA NIM)
**Frontend:** React 18 · Vite · TypeScript · TanStack Query & Virtual · React Router · Tailwind CSS
**Infra:** Docker Compose · GitHub Actions CI · k6 load testing · Netlify (frontend hosting)

## Getting Started

```bash
git clone https://github.com/arslanvuzmal/synape-os.git
cd synape-os
```

**Backend**
```bash
cp .env.example .env
# set NVIDIA_API_KEY and NVIDIA_MODEL in .env
docker compose up --build
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Without a reachable backend the frontend automatically runs in **Demo Mode** — every panel populates with seeded data so the UI is fully explorable standalone.

## Project Structure

```
synape-os/
├── backend/          # FastAPI + LangGraph agent orchestration
├── frontend/          # React + Vite dashboard (Orchestration Studio, Execution Vault)
├── docs/              # Architecture diagrams & assets
└── .github/workflows/ # CI: tests, build, k6 load-test gate
```

## About This Repository

`synape-os` is a clean, single-commit snapshot of the Synapse dashboard's functional source (backend, frontend, CI config) — published separately from the original development repo for a focused, production-facing view of the codebase.

## License

[MIT](LICENSE)
