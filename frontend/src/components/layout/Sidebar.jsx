import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Users,
  MapPin,
  Layers,
  TrendingUp,
  Sliders,
  Sparkles,
  UserCheck,
  FileText,
  History,
  Settings
} from 'lucide-react';

export default function Sidebar() {
  const navItems = [
    { label: 'Overview', to: '/', icon: LayoutDashboard },
    { label: 'Data Ingestion', to: '/upload', icon: UploadCloud },
    { label: 'Validation Runner', to: '/validate', icon: CheckCircle2 },
    { label: 'Record Anomalies', to: '/anomalies', icon: AlertTriangle },
    { label: 'Enumerator Analysis', to: '/enumerators', icon: Users },
    { label: 'Cluster Analysis', to: '/clusters', icon: MapPin },
    { label: 'Aggregate Indicators', to: '/aggregates', icon: Layers },
    { label: 'Temporal Trends', to: '/temporal', icon: TrendingUp },
    { label: 'Integrity Rules', to: '/rules', icon: Sliders },
    { label: 'AI Insights', to: '/insights', icon: Sparkles },
    { label: 'Human Review', to: '/reviews', icon: UserCheck },
    { label: 'Reports & Export', to: '/reports', icon: FileText },
    { label: 'Audit Logs', to: '/audit-logs', icon: History },
    { label: 'System Settings', to: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 min-h-[calc(100vh-65px)] flex flex-col justify-between p-4 shrink-0 select-none">
      <div>
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Navigation Modules
        </div>
        <nav className="space-y-1 mt-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-bold'
                      : 'hover:bg-slate-800/80 hover:text-white text-slate-400'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* System Status Box at Sidebar Bottom */}
      <div className="bg-slate-800/60 rounded-xl p-3.5 border border-slate-700/60 mt-6">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>PLFS Survey 2026</span>
        </div>
        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
          Unsupervised Isolation Forest + LOF & Historical Baseline Engine Active
        </p>
        <div className="mt-2.5 pt-2 border-t border-slate-700/60 flex items-center justify-between text-[10px] text-slate-400">
          <span>eSigma Gateway: v1.0</span>
          <span className="text-emerald-400 font-semibold">Ready</span>
        </div>
      </div>
    </aside>
  );
}
