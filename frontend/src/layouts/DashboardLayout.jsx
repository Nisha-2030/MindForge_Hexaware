import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  UploadCloud,
  ListChecks,
  AlertOctagon,
  FileSearch,
  BarChart3,
  Sparkles,
  Sliders,
  Settings as SettingsIcon,
  Database,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Zap
} from 'lucide-react';
import { useSurvey } from '../context/SurveyContext';

const NAV_ITEMS = [
  { name: 'Overview', path: '/', icon: LayoutDashboard },
  { name: 'Upload Survey', path: '/upload', icon: UploadCloud },
  { name: 'Response Analysis', path: '/responses', icon: ListChecks },
  { name: 'Flagged Responses', path: '/flagged', icon: AlertOctagon },
  { name: 'Response Details', path: '/details', icon: FileSearch },
  { name: 'Analytics & Reports', path: '/analytics', icon: BarChart3 },
  { name: 'AI Insights', path: '/insights', icon: Sparkles },
  { name: 'Data Quality Rules', path: '/rules', icon: Sliders },
  { name: 'Settings', path: '/settings', icon: SettingsIcon },
];

export const DashboardLayout = () => {
  const {
    surveys,
    activeSurveyId,
    activeSurvey,
    switchSurvey,
    loadDemo,
    isDemoLoading,
    backendConnected
  } = useSurvey();
  const location = useLocation();

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans">
      {/* Dark Navy Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 text-slate-300">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-brand-600 to-purple-500 rounded-xl text-white shadow-lg shadow-brand-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-white text-base tracking-tight leading-tight">SurveyTrust AI</h1>
              <p className="text-[11px] text-slate-400 font-medium">AI-Powered Survey Validation</p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive: active }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    active || isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Current Survey Card at Bottom */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40">
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span className="uppercase font-semibold tracking-wider">Active Survey</span>
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {activeSurvey?.is_analyzed ? 'Analyzed' : 'Ready'}
              </span>
            </div>
            <p className="font-bold text-white truncate" title={activeSurvey?.name || "No Survey Selected"}>
              {activeSurvey?.name || "No Survey Selected"}
            </p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-700/40">
              <span>{activeSurvey?.total_responses ? `${activeSurvey.total_responses.toLocaleString()} responses` : '--'}</span>
              <span className="font-bold text-brand-400">
                {activeSurvey?.summary?.overall_trust_score ? `${activeSurvey.summary.overall_trust_score}% Trust` : ''}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 shadow-sm z-10">
          {/* Active Survey Selector */}
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:block">
              Survey Project:
            </label>
            <select
              value={activeSurveyId || ''}
              onChange={(e) => switchSurvey(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 max-w-xs truncate"
            >
              {surveys.length === 0 ? (
                <option value="">No Surveys Available</option>
              ) : (
                surveys.map((s) => (
                  <option key={s.survey_id} value={s.survey_id}>
                    {s.name} ({s.total_responses} rows)
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Quick Actions & Status */}
          <div className="flex items-center gap-3">
            {/* Load Demo Survey Button */}
            <button
              onClick={loadDemo}
              disabled={isDemoLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200/80 rounded-lg text-xs font-bold transition-colors shadow-sm"
              title="One-click reload sample dataset"
            >
              {isDemoLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-brand-600 fill-brand-600" />
              )}
              <span>{isDemoLoading ? 'Loading Demo...' : 'Load Demo Survey'}</span>
            </button>

            {/* Backend Connectivity Status */}
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200 text-xs">
              <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-500' : 'bg-rose-500 animate-ping'}`} />
              <span className="text-slate-500 font-medium">
                {backendConnected ? 'Engine Connected' : 'Connecting Engine...'}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
