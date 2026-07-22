import React, { useState } from 'react';
import { useOrchestrationStream } from '../hooks/useOrchestrationStream';
import OrchestrationStudio from './OrchestrationStudio';

const STATUS_STYLES: Record<string, string> = {
  COMPLETED: 'bg-success/20 text-success',
  FAILED: 'bg-critical/20 text-critical',
  AWAITING_APPROVAL: 'bg-accent/20 text-accent',
  PROCESSING: 'bg-accent/20 text-accent',
  IDLE: 'bg-border text-textMuted',
};

export default function OrchestrationPanel({ jobId }: { jobId: string | null }) {
  const { logs, status, approve, deny } = useOrchestrationStream(jobId);
  const [view, setView] = useState<'LOG' | 'GRAPH'>('LOG');

  if (!jobId) {
    return (
      <div className="h-full flex items-center justify-center text-textMuted font-mono text-sm border border-border border-dashed bg-panel">
        [NO_JOB_SELECTED]
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex flex-col border border-border bg-panel">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border text-xs font-mono">
        <span className="text-textMuted">TARGET_JOB: {jobId}</span>
        <div className="flex items-center gap-3">
          <div className="flex border border-border">
            <button
              onClick={() => setView('LOG')}
              className={`px-2 py-0.5 uppercase ${view === 'LOG' ? 'bg-border text-textPrimary' : 'text-textMuted hover:text-textPrimary'}`}
            >
              Log
            </button>
            <button
              onClick={() => setView('GRAPH')}
              className={`px-2 py-0.5 uppercase border-l border-border ${view === 'GRAPH' ? 'bg-border text-textPrimary' : 'text-textMuted hover:text-textPrimary'}`}
            >
              Graph
            </button>
          </div>
          <span className={`px-2 py-0.5 rounded-sm ${STATUS_STYLES[status] ?? STATUS_STYLES.IDLE}`}>
            {status}
          </span>
        </div>
      </div>

      {status === 'AWAITING_APPROVAL' && (
        <div className="flex items-center justify-between gap-3 px-3 py-2 border-b border-border bg-accent/10">
          <span className="text-xs font-mono text-accent">
            High-risk tool call requires operator sign-off before execution.
          </span>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={deny}
              className="px-3 py-1 border border-critical text-critical text-xs font-mono hover:bg-critical/20 transition-colors"
            >
              DENY
            </button>
            <button
              onClick={approve}
              className="px-3 py-1 border border-success text-success text-xs font-mono hover:bg-success/20 transition-colors"
            >
              APPROVE
            </button>
          </div>
        </div>
      )}

      {view === 'LOG' ? (
        <div className="flex-1 overflow-auto min-h-0 p-3 font-mono text-xs leading-relaxed space-y-1">
          {logs.map((log, i) => (
            <div key={i} className="flex gap-4 border-b border-border/30 pb-1">
              <span className="text-textMuted w-20 shrink-0">{log.timestamp.split('T')[1]?.split('.')[0] ?? log.timestamp}</span>
              <span className={`w-16 shrink-0 ${log.level === 'ERROR' ? 'text-critical' : log.level === 'SUCCESS' ? 'text-success' : log.level === 'WARN' ? 'text-accent' : 'text-textPrimary'}`}>
                [{log.level}]
              </span>
              <span className="text-textMuted w-28 shrink-0 truncate">{log.step}</span>
              <span className="text-textPrimary flex-1">{log.message}</span>
            </div>
          ))}
        </div>
      ) : (
        <OrchestrationStudio logs={logs} />
      )}
    </div>
  );
}
