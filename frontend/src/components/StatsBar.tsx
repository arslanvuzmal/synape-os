import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListChecks, Loader, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';

type TaskRow = { id: string; status: string; created_at: string };
type TaskPage = { items: TaskRow[]; next_cursor: string | null };
type InfiniteTasks = { pages: TaskPage[] };

function StatBox({ label, value, icon: Icon, tone }: { label: string; value: number; icon: React.ElementType; tone: string }) {
  return (
    <div className="flex items-center gap-3 border border-border bg-panel px-3 py-2 flex-1 min-w-[120px]">
      <Icon size={18} className={tone} />
      <div>
        <div className="text-lg font-mono leading-none">{value}</div>
        <div className="text-[10px] font-mono uppercase text-textMuted tracking-wider">{label}</div>
      </div>
    </div>
  );
}

export default function StatsBar() {
  // Reads (and stays subscribed to) the same ['tasks'] cache entry that
  // VirtualizedDataTable's useInfiniteQuery populates, instead of issuing
  // its own fetch.
  const { data: cached } = useQuery<InfiniteTasks>({
    queryKey: ['tasks'],
    enabled: false,
    queryFn: async () => {
      throw new Error('StatsBar reads the cache populated by VirtualizedDataTable; it never fetches itself.');
    },
  });
  const rows = cached ? cached.pages.flatMap((p) => p.items) : [];

  const total = rows.length;
  const running = rows.filter((r) => r.status === 'RUNNING' || r.status === 'PENDING').length;
  const completed = rows.filter((r) => r.status === 'COMPLETED').length;
  const failed = rows.filter((r) => r.status === 'FAILED').length;
  const awaitingApproval = rows.filter((r) => r.status === 'PENDING_APPROVAL').length;

  return (
    <div className="flex gap-px bg-border">
      <StatBox label="Loaded Tasks" value={total} icon={ListChecks} tone="text-textMuted" />
      <StatBox label="Running" value={running} icon={Loader} tone="text-accent" />
      <StatBox label="Completed" value={completed} icon={CheckCircle2} tone="text-success" />
      <StatBox label="Failed" value={failed} icon={XCircle} tone="text-critical" />
      <StatBox label="Awaiting Approval" value={awaitingApproval} icon={ShieldAlert} tone="text-accent" />
    </div>
  );
}
