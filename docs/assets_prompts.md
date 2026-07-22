# Visual Assets

## Hero Image Prompt (Midjourney / DALL-E 3)
**Prompt:**
> Abstract neural network nodes connecting in a circular workflow, representing AI agents collaborating. Tokyo Night color palette (deep dark blues #1a1b26, neon green accents #9ece6a, soft cyan #7dcfff, and magenta #bb9af7). Glassmorphism UI elements floating subtly in the background. High-tech, enterprise software, sleek, premium, highly detailed, 8k resolution, cinematic lighting --ar 16:9 --v 6.0

## Architecture Diagram (Mermaid.js)
*Embed this directly into Notion, GitHub, or any Mermaid-compatible markdown renderer.*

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
    R -- Code Invalid (Bug Found) --> C
    R -- Code Valid --> H[Human-in-the-Loop Checkpoint]:::system
    H -- Rejected --> C
    H -- Approved --> D[Deployer Agent]:::deployer
    D --> End((End))
```
