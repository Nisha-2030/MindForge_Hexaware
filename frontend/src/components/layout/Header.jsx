import React, { useState } from 'react';
import { ShieldCheck, User, Bell, ChevronDown, Activity, Sparkles, Building2 } from 'lucide-react';

export default function Header({ currentRole, onRoleChange }) {
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);

  const roles = [
    { id: 'Administrator', title: 'Administrator', name: 'System Admin', dept: 'HQ Tech Wing' },
    { id: 'HSD Official', title: 'HSD Official', name: 'Dr. A. Verma', dept: 'Household Survey Division' },
    { id: 'Data Supervisor', title: 'Data Supervisor', name: 'Rajesh Sharma', dept: 'State Scrutiny Unit' },
    { id: 'Field Supervisor', title: 'Field Supervisor', name: 'Suresh Patel', dept: 'Regional Field Office' },
    { id: 'Analyst', title: 'Statistical Analyst', name: 'Priya Nair', dept: 'Survey Analytics Cell' }
  ];

  const currentRoleObj = roles.find(r => r.id === currentRole) || roles[2];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      {/* Top MoSPI Tricolor Strip */}
      <div className="h-1 bg-gradient-to-r from-orange-500 via-white to-emerald-600"></div>

      <div className="px-6 py-2.5 flex items-center justify-between">
        {/* Left Branding */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center text-amber-400 font-bold shadow-sm">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-bold text-slate-900 tracking-tight">
                INTELLIGENT SURVEY DATA VALIDATION PLATFORM
              </h1>
              <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                PLFS 2nd Layer
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              National Statistical Office (NSO) • Ministry of Statistics and Programme Implementation (MoSPI)
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center space-x-4">
          {/* Engine Status */}
          <div className="hidden md:flex items-center space-x-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>ML Validation Engine: Active (Local)</span>
          </div>

          {/* User Role Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
              className="flex items-center space-x-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                {currentRoleObj.name[0]}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-slate-800 leading-tight">{currentRoleObj.name}</div>
                <div className="text-[11px] text-blue-600 font-medium">{currentRoleObj.title}</div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {isRoleMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-fade-in">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Switch Active Role (RBAC)</p>
                </div>
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      onRoleChange(r.id);
                      setIsRoleMenuOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 hover:bg-blue-50 transition-colors flex items-center justify-between ${currentRole === r.id ? 'bg-blue-50/70 border-l-4 border-blue-600' : ''}`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800">{r.name}</div>
                      <div className="text-[11px] text-slate-500">{r.title} • {r.dept}</div>
                    </div>
                    {currentRole === r.id && (
                      <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
