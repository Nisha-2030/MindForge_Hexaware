import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';

const STAGES = [
  { id: 1, label: "Loading dataset into memory buffer" },
  { id: 2, label: "Preprocessing & semantic type inference" },
  { id: 3, label: "Executing deterministic rule validations" },
  { id: 4, label: "Running TF-IDF near-duplicate & hash matcher" },
  { id: 5, label: "Fitting Scikit-learn Isolation Forest model" },
  { id: 6, label: "Fusing multi-signal risk & trust scores" },
  { id: 7, label: "Generating executive summaries & insights" }
];

export const AnalysisLoaderModal = ({ isOpen, currentStep = 1, onComplete }) => {
  const [activeStep, setActiveStep] = useState(1);

  useEffect(() => {
    if (!isOpen) {
      setActiveStep(1);
      return;
    }
    // Simulate smooth progression across stages
    const interval = setInterval(() => {
      setActiveStep((prev) => {
        if (prev < STAGES.length) {
          return prev + 1;
        }
        return prev;
      });
    }, 450);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const progressPct = Math.round((activeStep / STAGES.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-200 text-center relative overflow-hidden">
        {/* Top subtle gradient accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-brand-500 via-purple-500 to-emerald-400 animate-pulse" />

        <div className="inline-flex items-center justify-center p-3.5 bg-brand-50 rounded-2xl text-brand-600 mb-4 ring-8 ring-brand-50/50">
          <Sparkles className="w-7 h-7 animate-bounce" />
        </div>

        <h3 className="text-xl font-extrabold text-slate-900">SurveyTrust Analysis Engine</h3>
        <p className="text-xs text-slate-500 mt-1">Executing multi-stage validation and ML trust algorithms</p>

        {/* Progress Bar */}
        <div className="mt-6 mb-6">
          <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
            <span>Stage {activeStep} of {STAGES.length}</span>
            <span className="text-brand-600 font-extrabold">{progressPct}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-brand-600 h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Stages list */}
        <div className="space-y-2.5 text-left bg-slate-50/80 p-4 rounded-2xl border border-slate-100">
          {STAGES.map((s) => {
            const isDone = activeStep > s.id;
            const isCurrent = activeStep === s.id;

            return (
              <div
                key={s.id}
                className={`flex items-center gap-3 text-xs transition-all duration-200 ${
                  isDone
                    ? 'text-slate-700 font-medium'
                    : isCurrent
                    ? 'text-brand-700 font-bold scale-[1.01]'
                    : 'text-slate-400 opacity-60'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-brand-600 animate-spin shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                )}
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
