import React from 'react';

export const KpiCard = ({ title, value, subtitle, icon: Icon, color = "indigo", badgeText }) => {
  const colorMap = {
    indigo: { bg: 'bg-indigo-50 text-indigo-600', border: 'border-indigo-100' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100' },
    amber: { bg: 'bg-amber-50 text-amber-600', border: 'border-amber-100' },
    rose: { bg: 'bg-rose-50 text-rose-600', border: 'border-rose-100' },
    red: { bg: 'bg-red-50 text-red-600', border: 'border-red-100' },
    purple: { bg: 'bg-purple-50 text-purple-600', border: 'border-purple-100' },
  };

  const currentTheme = colorMap[color] || colorMap.indigo;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-soft hover:shadow-card transition-all duration-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</span>
        {Icon && (
          <div className={`p-2 rounded-lg ${currentTheme.bg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {value !== undefined && value !== null ? value : '--'}
        </div>
        {badgeText && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
            {badgeText}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="mt-1 text-xs text-slate-500 font-medium truncate">{subtitle}</p>
      )}
    </div>
  );
};
