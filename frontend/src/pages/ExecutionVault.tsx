import React, { useState } from 'react';
import { Search, ChevronDown, ChevronRight, ShieldAlert } from 'lucide-react';
import { useExecutionVault } from '../hooks/useExecutionVault';
import { DEMO_WORKFLOWS } from '../data/demoSeed';

const WORKFLOW_NAME: Record<string, string> = Object.fromEntries(DEMO_WORKFLOWS.map((w) => [w.id, w.name]));

const LEVEL_STYLE: Record<string, string> = {
  SUCCESS: 'text-success',
  ERROR: 'text-critical',
  WARN: 'text-accent',
  INFO: 'text-textPrimary',
};

export default function ExecutionVault() {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } = useExecutionVault(search);

  const rows = data ? data.pages.flatMap((p) => p.items) : [];

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-h-0">
      <header className="flex items-center justify-between px-4 py-2 border-b border-border bg-panel gap-4">
        <div className="flex items-center gap-2 text-xs font-mono uppercase text-textMuted">
          <ShieldAlert size={14} />
          Execution Vault -- Immutable Audit Log
        </div>
        <div className="flex items-center gap-2 border border-border px-2 py-1 w-80">
          <Search size={12} className="text-textMuted shrink-0" />
          <input
            value={search}
            onChange={(e) => setExpanded(null) || setSearch(e.target.value)}
            placeholder="Search job id, node, tool, message..."
            className="bg-transparent flex-1 text-xs font-mono text-textPrimary placeholder:text-textMuted focus:outline-none"
          />
        </div>
      </header>

      <div className="flex-1 overflow-auto min-h-0 p-4">
        <div className="border border-border bg-panel">
          <div className="flex px-3 py-1.5 border-b border-border text-[10px] font-mono text-textMuted uppercase tracking-wider">
            <div className="w-6 shrink-0" />
            <div className="w-20 shrink-0">Time</div>
            <div className="w-48 shrink-0">Job ID</div>
            <div className="w-32 shrink-0">Node</div>
            <div className="flex-1">Message</div>
            <div className="w-28 shrink-0 text-right">Tokens</div>
            <div className="w-20 shrink-0 text-right">Latency</div>
          </div>

          {rows.map((entry) => {
            const isOpen = expanded === entry.id;
            return (
              <div key={entry.id} className="border-b border-border/40 last:border-b-0">
                <div
                  onClick={() => setExpanded(isOpen ? null : entry.id)}
                  className="flex items-center px-3 py-1.5 text-xs font-mono hover:bg-border/40 cursor-pointer"
                >
                  <div className="w-6 shrink-0 text-textMuted">
                    {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  </div>
                  <div className="w-20 shrink-0 text-textMuted">{entry.created_at.split('T')[1]?.split('.')[0]}</div>
                  <div className="w-48 shrink-0 truncate text-textMuted">{entry.job_id}</div>
                  <div className="w-32 shrink-0 truncate">{entry.node}</div>
                  <div className={`flex-1 truncate ${LEVEL_STYLE[entry.level] ?? 'text-textPrimary'}`}>{entry.message}</div>
                  <div className="w-28 shrink-0 text-right text-textMuted">{entry.tokens_prompt + entry.tokens_completion} tok</div>
                  <div className="w-20 shrink-0 text-right text-textMuted">{entry.latency_ms}ms</div>
                </div>

                {isOpen && (
                  <div className="px-3 pb-3 pl-12 text-xs font-mono space-y-2 bg-base">
                    <div>
                      <div className="text-textMuted uppercase text-[10px] mb-1">Reasoning</div>
                      <div className="text-textPrimary">{entry.reasoning}</div>
                    </div>
                    <div>
                      <div className="text-textMuted uppercase text-[10px] mb-1">
                        Workflow
                      </div>
                      <div className="text-textPrimary">{WORKFLOW_NAME[entry.workflow_id] ?? entry.workflow_id}</div>
                    </div>
                    {entry.tool_call && (
                      <div>
                        <div className="text-textMuted uppercase text-[10px] mb-1 flex items-center gap-1">
                          Tool Call: {entry.tool_call.tool_name}
                          {entry.tool_call.dangerous && (
                            <span className="text-critical ml-1">[HIGH RISK -- HITL GATED]</span>
                          )}
                        </div>
                        <pre className="border border-border bg-panel p-2 overflow-auto text-[11px] text-textPrimary whitespace-pre-wrap">
{JSON.stringify({ request: entry.tool_call.request, response: entry.tool_call.response, status: entry.tool_call.status }, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {status === 'pending' && (
            <div className="px-3 py-4 text-xs font-mono text-textMuted">Loading audit trail...</div>
          )}

          {rows.length === 0 && status !== 'pending' && (
            <div className="px-3 py-4 text-xs font-mono text-textMuted">No matching execution log entries.</div>
          )}

          {hasNextPage && (
            <div className="p-2 border-t border-border">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="w-full py-1.5 border border-border text-xs font-mono uppercase text-textMuted hover:bg-border hover:text-textPrimary transition-colors disabled:opacity-40"
              >
                {isFetchingNextPage ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
