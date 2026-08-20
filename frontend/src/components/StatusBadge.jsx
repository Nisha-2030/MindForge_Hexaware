import React from 'react';
import { ShieldCheck, AlertTriangle, ShieldAlert, XCircle } from 'lucide-react';

export const StatusBadge = ({ status, size = "md", showIcon = true }) => {
  const normStatus = (status || "").toUpperCase();

  const configs = {
    'TRUSTED': {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      icon: ShieldCheck,
      label: 'TRUSTED'
    },
    'NEEDS REVIEW': {
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      icon: AlertTriangle,
      label: 'NEEDS REVIEW'
    },
    'SUSPICIOUS': {
      bg: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      icon: ShieldAlert,
      label: 'SUSPICIOUS'
    },
    'INVALID': {
      bg: 'bg-red-100 text-red-800 border-red-300',
      dot: 'bg-red-600',
      icon: XCircle,
      label: 'INVALID'
    }
  };

  const current = configs[normStatus] || {
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
    icon: ShieldCheck,
    label: normStatus || 'UNKNOWN'
  };

  const Icon = current.icon;
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-xs" : size === "lg" ? "px-3.5 py-1.5 text-sm" : "px-2.5 py-1 text-xs";

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${current.bg} ${sizeClasses}`}>
      {showIcon && <Icon className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />}
      <span>{current.label}</span>
    </span>
  );
};
