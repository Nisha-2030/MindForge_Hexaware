import React from 'react';

export const EvidenceBar = ({ label, score = 0, sublabel, max = 100, threshold = 60, unit = "%" }) => {
  const cleanScore = Math.max(0, Math.min(max, score || 0));
  const pct = (cleanScore / max) * 100;

  let barColor = "bg-emerald-500";
  let textColor = "text-emerald-700";

  if (cleanScore >= 70) {
    barColor = "bg-rose-500";
    textColor = "text-rose-700";
  } else if (cleanScore >= 30) {
    barColor = "bg-amber-500";
    textColor = "text-amber-700";
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-700">{label}</span>
        <span className={`font-bold ${textColor}`}>
          {cleanScore.toFixed(0)}{unit}
        </span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/60">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {sublabel && (
        <p className="text-[11px] text-slate-500 font-medium truncate">{sublabel}</p>
      )}
    </div>
  );
};
