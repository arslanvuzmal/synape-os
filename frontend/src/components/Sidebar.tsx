import React from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, Circle, ShieldCheck } from 'lucide-react';
import { useDemoMode } from '../hooks/useDemoMode';

const NAV_ITEMS = [
  { to: '/', label: 'Orchestration', icon: Activity },
  { to: '/vault', label: 'Execution Vault', icon: ShieldCheck },
];

export default function Sidebar({ apiOnline }: { apiOnline: boolean }) {
  const demoMode = useDemoMode();

  return (
    <aside className="w-14 md:w-48 shrink-0 border-r border-border bg-panel flex flex-col">
      <div className="h-12 flex items-center justify-center md:justify-start md:px-4 border-b border-border">
        <span className="font-bold tracking-widest text-xs uppercase hidden md:inline">SYNAPSE_OS</span>
        <span className="font-bold text-xs uppercase md:hidden">S</span>
      </div>

      <nav className="flex-1 py-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase transition-colors ${
                isActive
                  ? 'text-textPrimary bg-border/60 border-l-2 border-accent'
                  : 'text-textMuted border-l-2 border-transparent hover:text-textPrimary hover:bg-border/30'
              }`
            }
          >
            <Icon size={14} className="shrink-0" />
            <span className="hidden md:inline">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-border flex items-center gap-2 text-[10px] font-mono uppercase text-textMuted">
        <Circle
          size={8}
          className={demoMode ? 'fill-accent text-accent' : apiOnline ? 'fill-success text-success' : 'fill-critical text-critical'}
        />
        <span className="hidden md:inline">
          {demoMode ? 'Demo Mode' : apiOnline ? 'API Online' : 'API Offline'}
        </span>
      </div>
    </aside>
  );
}
