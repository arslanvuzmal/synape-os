import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { DEMO_EXECUTION_LOGS, ExecutionLogEntry } from '../data/demoSeed';

export type LogPage = { items: ExecutionLogEntry[]; next_cursor: string | null };

const PAGE_SIZE = 15;

function demoPage(cursor: string | null, search: string): LogPage {
  const q = search.trim().toLowerCase();
  const filtered = q
    ? DEMO_EXECUTION_LOGS.filter((l) =>
        l.message.toLowerCase().includes(q) ||
        l.job_id.toLowerCase().includes(q) ||
        l.node.toLowerCase().includes(q) ||
        (l.tool_call?.tool_name.toLowerCase().includes(q) ?? false))
    : DEMO_EXECUTION_LOGS;

  const startIndex = cursor ? filtered.findIndex((l) => l.id === cursor) + 1 : 0;
  const items = filtered.slice(startIndex, startIndex + PAGE_SIZE);
  const next = startIndex + PAGE_SIZE < filtered.length ? items[items.length - 1]?.id ?? null : null;
  return { items, next_cursor: next };
}

// Same cursor-pagination shape as VirtualizedDataTable's ['tasks'] query --
// tries a real backend endpoint first, falls back to the seeded audit trail
// client-side (paginated identically) when none is reachable.
export function useExecutionVault(search: string) {
  const queryClient = useQueryClient();

  return useInfiniteQuery({
    queryKey: ['execution-vault', search],
    queryFn: async ({ pageParam }: { pageParam: string | null }): Promise<LogPage> => {
      try {
        const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
        if (pageParam) params.set('cursor', pageParam);
        if (search) params.set('q', search);
        const res = await fetch(`/api/v1/execution-logs?${params.toString()}`);
        if (!res.ok) throw new Error(`Failed to fetch execution logs: ${res.status}`);
        queryClient.setQueryData(['demo-mode'], false);
        return res.json();
      } catch {
        queryClient.setQueryData(['demo-mode'], true);
        return demoPage(pageParam, search);
      }
    },
    getNextPageParam: (lastPage: LogPage) => lastPage.next_cursor,
    initialPageParam: null as string | null,
  });
}
