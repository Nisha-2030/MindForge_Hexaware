import React from 'react';

export const TrustGauge = ({ score = 85, size = 180, label = "Trust Score", isRisk = false }) => {
  // score is 0 - 100
  const cleanScore = Math.max(0, Math.min(100, score || 0));
  const strokeWidth = 14;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = radius * 2 * Math.PI;
  // Use 240-degree arc
  const arcAngle = 240;
  const arcLength = (arcAngle / 360) * circumference;
  const strokeDashoffset = arcLength - (cleanScore / 100) * arcLength;

  // Determine color
  let strokeColor = "#10B981"; // Emerald
  let glowColor = "rgba(16, 185, 129, 0.2)";
  let badgeBg = "bg-emerald-50 text-emerald-700";

  if (isRisk) {
    if (cleanScore > 70) {
      strokeColor = "#EF4444";
      glowColor = "rgba(239, 68, 68, 0.2)";
      badgeBg = "bg-rose-50 text-rose-700";
    } else if (cleanScore > 30) {
      strokeColor = "#F59E0B";
      glowColor = "rgba(245, 158, 11, 0.2)";
      badgeBg = "bg-amber-50 text-amber-700";
    } else {
      strokeColor = "#10B981";
      glowColor = "rgba(16, 185, 129, 0.2)";
      badgeBg = "bg-emerald-50 text-emerald-700";
    }
  } else {
    if (cleanScore >= 70) {
      strokeColor = "#10B981";
      glowColor = "rgba(16, 185, 129, 0.2)";
      badgeBg = "bg-emerald-50 text-emerald-700";
    } else if (cleanScore >= 30) {
      strokeColor = "#F59E0B";
      glowColor = "rgba(245, 158, 11, 0.2)";
      badgeBg = "bg-amber-50 text-amber-700";
    } else {
      strokeColor = "#EF4444";
      glowColor = "rgba(239, 68, 68, 0.2)";
      badgeBg = "bg-rose-50 text-rose-700";
    }
  }

  const rotation = 150; // Start at bottom left

  return (
    <div className="flex flex-col items-center justify-center relative">
      <svg width={size} height={size} className="transform rotate-0">
        {/* Background Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={0}
          strokeLinecap="round"
          transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
        />
        {/* Active Progress Arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.4s ease',
            filter: `drop-shadow(0 0 6px ${glowColor})`
          }}
          transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
        />
      </svg>
      
      {/* Center Value */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
        <span className="text-4xl font-extrabold tracking-tight text-slate-800">
          {cleanScore}
          <span className="text-xl font-medium text-slate-400">/100</span>
        </span>
        <span className={`text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full mt-1 ${badgeBg}`}>
          {label}
        </span>
      </div>
    </div>
  );
};
