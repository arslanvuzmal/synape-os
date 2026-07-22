import { useState, useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  DEMO_SCRIPT_BEFORE_APPROVAL,
  DEMO_SCRIPT_AFTER_APPROVAL,
  DEMO_SCRIPT_DENIED,
  DEMO_EXECUTION_LOGS,
  DEMO_TASKS,
} from '../data/demoSeed';

type LogEntry = {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  message: string;
  step: string;
};

type StreamStatus = 'IDLE' | 'PROCESSING' | 'AWAITING_APPROVAL' | 'COMPLETED' | 'FAILED';

function taskStatusToStreamStatus(status: string): StreamStatus {
  switch (status) {
    case 'COMPLETED': return 'COMPLETED';
    case 'FAILED': return 'FAILED';
    case 'PENDING_APPROVAL': return 'AWAITING_APPROVAL';
    default: return 'PROCESSING'; // RUNNING / PENDING
  }
}

// Demo jobs (id prefixed "demo-") never open a real SSE connection. Two
// cases:
//  - Seeded historical jobs (present in DEMO_EXECUTION_LOGS) replay their
//    own recorded audit trail instantly, exactly as an Execution Vault
//    lookup would.
//  - Freshly created jobs (submitted via ExecuteJobModal this session)
//    animate the generic script live, pausing at human_approval until
//    approve()/deny() is called -- this is the HITL checkpoint.
function useDemoOrchestrationStream(jobId: string | null) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState<StreamStatus>('IDLE');
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const queryClient = useQueryClient();

  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };

  // Keeps the Global Task Queue's status in sync after an approve/deny
  // decision, instead of leaving it stuck on the pre-decision status.
  const patchTaskStatus = (newStatus: 'COMPLETED' | 'FAILED') => {
    if (!jobId) return;
    queryClient.setQueryData(['tasks'], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        pages: old.pages.map((page: any) => ({
          ...page,
          items: page.items.map((t: any) => (t.id === jobId ? { ...t, status: newStatus } : t)),
        })),
      };
    });
  };

  useEffect(() => {
    clearTimers();

    if (!jobId || !jobId.startsWith('demo-')) {
      setStatus('IDLE');
      setLogs([]);
      return;
    }

    const seededEntries = DEMO_EXECUTION_LOGS.filter((l) => l.job_id === jobId).slice().reverse();

    if (seededEntries.length > 0) {
      // Historical seed job: show its real recorded trail immediately.
      const task = DEMO_TASKS.find((t) => t.id === jobId);
      setLogs(seededEntries.map((e) => ({
        timestamp: e.created_at,
        level: e.level,
        message: e.message,
        step: e.node,
      })));
      setStatus(task ? taskStatusToStreamStatus(task.status) : 'COMPLETED');
      return;
    }

    // Freshly submitted job: animate the live script from scratch.
    setStatus('PROCESSING');
    setLogs([{ timestamp: new Date().toISOString(), level: 'INFO', message: `Initializing telemetry for Job [${jobId}]...`, step: 'SYSTEM' }]);

    let elapsed = 0;
    DEMO_SCRIPT_BEFORE_APPROVAL.forEach((entry, i) => {
      elapsed += entry.delayMs;
      timeouts.current.push(setTimeout(() => {
        setLogs((prev) => [...prev, { timestamp: new Date().toISOString(), level: entry.level, message: entry.message, step: entry.step }]);
        if (i === DEMO_SCRIPT_BEFORE_APPROVAL.length - 1) setStatus('AWAITING_APPROVAL');
      }, elapsed));
    });

    return clearTimers;
  }, [jobId]);

  const approve = useCallback(() => {
    setStatus((current) => {
      if (current !== 'AWAITING_APPROVAL') return current;
      let elapsed = 0;
      DEMO_SCRIPT_AFTER_APPROVAL.forEach((entry, i) => {
        elapsed += entry.delayMs;
        timeouts.current.push(setTimeout(() => {
          setLogs((prev) => [...prev, { timestamp: new Date().toISOString(), level: entry.level, message: entry.message, step: entry.step }]);
          if (i === DEMO_SCRIPT_AFTER_APPROVAL.length - 1) {
            setStatus('COMPLETED');
            patchTaskStatus('COMPLETED');
          }
        }, elapsed));
      });
      return 'PROCESSING';
    });
  }, [jobId]);

  const deny = useCallback(() => {
    setStatus((current) => {
      if (current !== 'AWAITING_APPROVAL') return current;
      setLogs((prev) => [...prev, { timestamp: new Date().toISOString(), level: DEMO_SCRIPT_DENIED.level, message: DEMO_SCRIPT_DENIED.message, step: DEMO_SCRIPT_DENIED.step }]);
      patchTaskStatus('FAILED');
      return 'FAILED';
    });
  }, [jobId]);

  return { logs, status, approve, deny };
}

function useLiveOrchestrationStream(jobId: string | null) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState<StreamStatus>('IDLE');
  const retryCount = useRef(0);

  useEffect(() => {
    if (!jobId || jobId.startsWith('demo-')) {
      setStatus('IDLE');
      setLogs([]);
      return;
    }

    setStatus('PROCESSING');
    setLogs([{ timestamp: new Date().toISOString(), level: 'INFO', message: `Initializing telemetry for Job [${jobId}]...`, step: '0/0' }]);

    let eventSource: EventSource;
    let retryTimeout: ReturnType<typeof setTimeout>;

    const connectSSE = () => {
      // Relative path so this goes through the Netlify/Vercel /api/v1/*
      // rewrite (or the Vite dev proxy) instead of a hardcoded host.
      eventSource = new EventSource(`/api/v1/tasks/${jobId}/stream`);

      eventSource.onmessage = (event) => {
        retryCount.current = 0;
        const data = JSON.parse(event.data);

        setLogs((prev) => [...prev, {
          timestamp: data.timestamp || new Date().toISOString(),
          level: data.level || 'INFO',
          message: data.message,
          step: data.node || data.step || 'SYSTEM',
        }]);

        if (data.status === 'COMPLETED' || data.status === 'FAILED') {
          setStatus(data.status);
          eventSource.close();
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        const backoffTime = Math.min(1000 * (2 ** retryCount.current), 30000);
        retryCount.current += 1;

        setLogs((prev) => [...prev, {
          timestamp: new Date().toISOString(),
          level: 'ERROR',
          message: `Connection to orchestration bus lost. Retrying in ${backoffTime / 1000}s...`,
          step: 'SYSTEM',
        }]);

        retryTimeout = setTimeout(connectSSE, backoffTime);
      };
    };

    connectSSE();

    return () => {
      if (eventSource) eventSource.close();
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, [jobId]);

  return { logs, status, approve: () => {}, deny: () => {} };
}

export function useOrchestrationStream(jobId: string | null) {
  const isDemo = !!jobId && jobId.startsWith('demo-');
  // Both hooks always run (rules of hooks) -- each is a no-op internally
  // unless jobId matches its case, so only one ever does real work.
  const demo = useDemoOrchestrationStream(jobId);
  const live = useLiveOrchestrationStream(jobId);
  return isDemo ? demo : live;
}
