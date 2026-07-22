import React, { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { DEMO_TASKS } from '../data/demoSeed';

type TaskRow = { id: string; status: string; created_at: string };
type TaskPage = { items: TaskRow[]; next_cursor: string | null };

// PENDING_APPROVAL is long enough to be indistinguishable from PENDING once
// truncated to the status column's width -- give it a short, distinct label.
const STATUS_LABEL: Record<string, string> = { PENDING_APPROVAL: 'NEEDS APPROVAL' };

// Smaller than the real backend's page size so scrolling through the seed
// set actually exercises cursor pagination/infinite-scroll, instead of
// loading all 24 demo rows in a single page.
const DEMO_PAGE_SIZE = 8;

function demoPage(cursor: string | null): TaskPage {
  const startIndex = cursor ? DEMO_TASKS.findIndex((t) => t.id === cursor) + 1 : 0;
  const items = DEMO_TASKS.slice(startIndex, startIndex + DEMO_PAGE_SIZE);
  const next = startIndex + DEMO_PAGE_SIZE < DEMO_TASKS.length ? items[items.length - 1]?.id ?? null : null;
  return { items, next_cursor: next };
}

export default function VirtualizedDataTable({ onSelectJob }: { onSelectJob: (id: string) => void }) {
  const queryClient = useQueryClient();

  // Fetch data cursor-paginated from the backend (relative path so it goes
  // through the Netlify/Vercel /api/v1/* rewrite, same as the SSE hooks).
  // Falls back to seeded demo data -- paginated the same way -- when no
  // backend is reachable, so the grid/virtualization still demos live.
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status
  } = useInfiniteQuery({
    queryKey: ['tasks'],
    queryFn: async ({ pageParam }: { pageParam: string | null }): Promise<TaskPage> => {
      try {
        const params = new URLSearchParams({ limit: '50' });
        if (pageParam) params.set('cursor', pageParam);
        const res = await fetch(`/api/v1/tasks?${params.toString()}`);
        if (!res.ok) throw new Error(`Failed to fetch tasks: ${res.status}`);
        queryClient.setQueryData(['demo-mode'], false);
        return res.json();
      } catch {
        queryClient.setQueryData(['demo-mode'], true);
        return demoPage(pageParam);
      }
    },
    getNextPageParam: (lastPage: TaskPage) => lastPage.next_cursor,
    initialPageParam: null as string | null,
  });

  const allRows = data ? data.pages.flatMap((page: TaskPage) => page.items) : [];
  const parentRef = useRef<HTMLDivElement>(null);

  // Virtualize the list
  const rowVirtualizer = useVirtualizer({
    count: hasNextPage ? allRows.length + 1 : allRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36, // Strict 36px row height for high density
    overscan: 10,
  });

  // Handle scroll to load more
  React.useEffect(() => {
    const [lastItem] = [...rowVirtualizer.getVirtualItems()].reverse();
    if (!lastItem) return;
    if (lastItem.index >= allRows.length - 1 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, fetchNextPage, allRows.length, isFetchingNextPage, rowVirtualizer.getVirtualItems()]);

  return (
    <div className="border border-border bg-panel flex flex-col h-full min-h-0 rounded-sm">
      <div className="flex px-3 py-1.5 border-b border-border text-xs font-mono text-textMuted uppercase tracking-wider">
        <div className="w-1/3">Job ID</div>
        <div className="w-1/3">Status</div>
        <div className="w-1/3 text-right">Timestamp</div>
      </div>

      <div ref={parentRef} className="flex-1 overflow-auto min-h-0">
        <div
          style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const isLoaderRow = virtualRow.index > allRows.length - 1;
            const task = allRows[virtualRow.index];

            return (
              <div
                key={virtualRow.index}
                onClick={() => task && onSelectJob(task.id)}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="flex items-center px-3 border-b border-border text-sm hover:bg-border transition-colors cursor-pointer"
              >
                {isLoaderRow ? (
                  <div className="text-textMuted font-mono">Loading more records...</div>
                ) : (
                  <>
                    <div className="w-1/3 font-mono truncate">{task.id}</div>
                    <div className="w-1/3 flex items-center overflow-hidden">
                      <span className={`w-2 h-2 mr-2 rounded-full shrink-0 ${task.status === 'COMPLETED' ? 'bg-success' : task.status === 'FAILED' ? 'bg-critical' : 'bg-accent animate-pulse'}`} />
                      <span className="truncate">{STATUS_LABEL[task.status] ?? task.status}</span>
                    </div>
                    <div className="w-1/3 text-right text-textMuted font-mono text-xs">{task.created_at.split('T')[1].split('.')[0]}</div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
