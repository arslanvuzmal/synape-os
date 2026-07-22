import React from 'react';

type LogEntry = { timestamp: string; level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS'; message: string; step: string };

// Mirrors the actual LangGraph topology in backend/app/graph.py: a linear
// pipeline with two conditional loop-back edges (reviewer -> coder on an
// INVALID verdict, human_approval -> coder on denial).
const GRAPH_NODES: { id: string; label: string; loopNote?: string }[] = [
  { id: 'planner_agent', label: 'PLANNER_AGENT' },
  { id: 'coder_agent', label: 'CODER_AGENT' },
  { id: 'reviewer_agent', label: 'REVIEWER_AGENT', loopNote: 'loops back to CODER_AGENT if INVALID' },
  { id: 'human_approval', label: 'HUMAN_APPROVAL', loopNote: 'loops back to CODER_AGENT if DENIED' },
  { id: 'deployer_agent', label: 'DEPLOYER_AGENT' },
];

function nodeState(nodeId: string, logs: LogEntry[]): { level: LogEntry['level'] | null; lastMessage: string | null; count: number } {
  const entries = logs.filter((l) => l.step === nodeId);
  if (entries.length === 0) return { level: null, lastMessage: null, count: 0 };
  const last = entries[entries.length - 1];
  return { level: last.level, lastMessage: last.message, count: entries.length };
}

function StatusBadge({ level }: { level: LogEntry['level'] | null }) {
  if (level === null) return <span className="text-textMuted">○ PENDING</span>;
  if (level === 'SUCCESS') return <span className="text-success">● SUCCESS</span>;
  if (level === 'ERROR') return <span className="text-critical">✕ ERROR</span>;
  if (level === 'WARN') return <span className="text-accent">⏸ AWAITING</span>;
  return <span className="text-accent animate-pulse">◐ RUNNING</span>;
}

export default function OrchestrationStudio({ logs }: { logs: LogEntry[] }) {
  return (
    <div className="h-full min-h-0 overflow-auto p-4 font-mono text-xs">
      {GRAPH_NODES.map((node, i) => {
        const state = nodeState(node.id, logs);
        const isLast = i === GRAPH_NODES.length - 1;
        return (
          <div key={node.id} className="flex">
            <div className="flex flex-col items-center w-4 shrink-0 text-textMuted">
              <span>{i === 0 ? '┌' : '├'}</span>
              {!isLast && <span className="flex-1">│</span>}
            </div>
            <div className="pb-6 pl-3 flex-1">
              <div className="flex items-center justify-between gap-3 border border-border bg-panel px-3 py-2">
                <span className="text-textPrimary tracking-wider">{node.label}</span>
                <StatusBadge level={state.level} />
              </div>
              {state.lastMessage && (
                <div className="text-textMuted mt-1 pl-1">{state.lastMessage}</div>
              )}
              {node.loopNote && (
                <div className="text-textMuted/70 mt-1 pl-1">↻ {node.loopNote}</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
