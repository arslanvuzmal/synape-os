import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import VirtualizedDataTable from './components/VirtualizedDataTable';
import OrchestrationPanel from './components/OrchestrationPanel';
import Sidebar from './components/Sidebar';
import StatsBar from './components/StatsBar';
import ExecuteJobModal from './components/ExecuteJobModal';
import ExecutionVault from './pages/ExecutionVault';
import { useApiHealth } from './hooks/useApiHealth';
import { useDemoMode } from './hooks/useDemoMode';
import { DEMO_TASKS } from './data/demoSeed';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

function Layout() {
  const apiOnline = useApiHealth();
  return (
    <div className="h-screen w-screen flex bg-base text-textPrimary overflow-hidden font-sans">
      <Sidebar apiOnline={apiOnline} />
      <Outlet />
    </div>
  );
}

function OrchestrationPage() {
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const demoMode = useDemoMode();

  // Once demo mode kicks in (no real backend reachable), auto-select a
  // running seed job so the orchestration stream is visibly live right
  // away instead of requiring a click first.
  useEffect(() => {
    if (demoMode && activeJobId === null) {
      const running = DEMO_TASKS.find((t) => t.status === 'RUNNING');
      if (running) setActiveJobId(running.id);
    }
  }, [demoMode, activeJobId]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-h-0">
      {/* Header bar: Strict 1px border, no drop shadows */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-border bg-panel">
        <div className="font-mono text-xs text-textMuted border border-border px-1.5 py-0.5">v2.0.0-ENTERPRISE</div>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1 border border-border hover:bg-border text-xs font-mono transition-colors"
        >
          EXECUTE_JOB
        </button>
      </header>

      <div className="p-4 pb-0">
        <StatsBar />
      </div>

      {/* Main Grid Workspace */}
      <main className="flex-1 grid grid-cols-12 gap-px bg-border overflow-hidden m-4 border border-border min-h-0">

        {/* Left Panel: Job Execution Stream */}
        <section className="col-span-8 bg-base p-4 flex flex-col min-h-0">
          <h2 className="text-xs font-mono text-textMuted uppercase mb-2">Active Orchestration Stream</h2>
          <OrchestrationPanel jobId={activeJobId} />
        </section>

        {/* Right Panel: Data Grid */}
        <section className="col-span-4 bg-base p-4 flex flex-col border-l border-border min-h-0">
           <h2 className="text-xs font-mono text-textMuted uppercase mb-2">Global Task Queue</h2>
           <VirtualizedDataTable onSelectJob={setActiveJobId} />
        </section>

      </main>

      {showModal && (
        <ExecuteJobModal
          onClose={() => setShowModal(false)}
          onJobCreated={setActiveJobId}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<OrchestrationPage />} />
            <Route path="/vault" element={<ExecutionVault />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
