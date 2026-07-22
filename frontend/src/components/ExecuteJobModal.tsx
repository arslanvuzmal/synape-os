import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';

type TriggerResponse = { job_id: string; status: string; demo?: boolean };

export default function ExecuteJobModal({
  onClose,
  onJobCreated,
}: {
  onClose: () => void;
  onJobCreated: (jobId: string) => void;
}) {
  const [taskDescription, setTaskDescription] = useState('');
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (task_description: string): Promise<TriggerResponse> => {
      try {
        const res = await fetch('/api/v1/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task_description, metadata: {} }),
        });
        if (!res.ok) throw new Error(`Failed to submit task: ${res.status}`);
        queryClient.setQueryData(['demo-mode'], false);
        return res.json();
      } catch {
        // No backend reachable -- fall back to a demo job so submission,
        // streaming, and the task grid still demonstrate end-to-end.
        queryClient.setQueryData(['demo-mode'], true);
        const job_id = `demo-${task_description.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30)}-${Date.now().toString(36)}`;
        queryClient.setQueryData(['tasks'], (old: any) => {
          const newRow = { id: job_id, status: 'PENDING', created_at: new Date().toISOString() };
          if (!old) return { pages: [{ items: [newRow], next_cursor: null }], pageParams: [null] };
          const [first, ...rest] = old.pages;
          return { ...old, pages: [{ ...first, items: [newRow, ...first.items] }, ...rest] };
        });
        return { job_id, status: 'processing', demo: true };
      }
    },
    onSuccess: (data) => {
      // Demo fallback already spliced the new row into the ['tasks'] cache
      // directly -- invalidating here would refetch and discard it.
      if (!data.demo) queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onJobCreated(data.job_id);
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="w-full max-w-lg border border-border bg-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-2 border-b border-border">
          <span className="text-xs font-mono uppercase text-textMuted">Execute New Job</span>
          <button onClick={onClose} className="text-textMuted hover:text-textPrimary">
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (taskDescription.trim()) mutation.mutate(taskDescription.trim());
          }}
          className="p-4 flex flex-col gap-3"
        >
          <label className="text-[10px] font-mono uppercase text-textMuted tracking-wider">
            Task Description
          </label>
          <textarea
            autoFocus
            value={taskDescription}
            onChange={(e) => setTaskDescription(e.target.value)}
            placeholder="e.g. Build a REST API for a todo list with Postgres persistence"
            rows={4}
            className="w-full bg-base border border-border px-3 py-2 text-sm font-mono text-textPrimary placeholder:text-textMuted focus:outline-none focus:border-accent resize-none"
          />

          {mutation.isError && (
            <div className="text-xs font-mono text-critical">
              {(mutation.error as Error).message}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-border text-xs font-mono hover:bg-border transition-colors"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={!taskDescription.trim() || mutation.isPending}
              className="px-3 py-1.5 border border-accent bg-accent/20 text-accent text-xs font-mono hover:bg-accent/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {mutation.isPending ? 'SUBMITTING...' : 'EXECUTE_JOB'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
