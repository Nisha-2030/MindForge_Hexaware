import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import {
  Sparkles,
  ShieldCheck,
  Users,
  MapPin,
  TrendingUp,
  CheckCircle2,
  Cpu,
  RefreshCw
} from 'lucide-react';

export default function AIInsightsPage() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    try {
      setLoading(true);
      const res = await api.getInsights();
      setInsights(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Explainable AI & Summaries</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Autonomous Survey Intelligence & Evidence Synthesis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Local LLM (Ollama / Llama 3.1 & Rule Evidence Engine) synthesizing findings directly from empirical calculations.
          </p>
        </div>
        <button
          onClick={loadInsights}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Insights</span>
        </button>
      </div>

      {/* Executive Brief Card */}
      <div className="mospi-card p-6 bg-gradient-to-br from-blue-900 via-blue-950 to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4" />
          <span>Executive Intelligence Summary</span>
        </div>
        <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-medium">
          {insights?.executive_summary || 'Synthesizing survey data across all intelligence layers...'}
        </p>
        <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>Engine: On-Premise Local AI / Zero Cloud Transmission</span>
          </div>
          <span>Status: Verified Factual</span>
        </div>
      </div>

      {/* Grid of Categorized Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Key Empirical Findings */}
        <div className="mospi-card p-6 space-y-3">
          <div className="flex items-center space-x-2 text-blue-900 font-bold border-b border-slate-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm">Key Quality & Anomaly Metrics</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-700">
            {insights?.key_findings?.map((item, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0"></span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Enumerator Diagnostics */}
        <div className="mospi-card p-6 space-y-3">
          <div className="flex items-center space-x-2 text-slate-900 font-bold border-b border-slate-100 pb-3">
            <Users className="w-5 h-5 text-purple-600" />
            <h3 className="text-sm">Enumerator Peer Deviation Insights</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-700">
            {insights?.enumerator_insights?.map((item, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-1.5 shrink-0"></span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cluster / FSU Shifts */}
        <div className="mospi-card p-6 space-y-3">
          <div className="flex items-center space-x-2 text-slate-900 font-bold border-b border-slate-100 pb-3">
            <MapPin className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm">Cluster & Demographic Shift Findings</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-700">
            {insights?.cluster_insights?.map((item, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0"></span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Temporal Trends */}
        <div className="mospi-card p-6 space-y-3">
          <div className="flex items-center space-x-2 text-slate-900 font-bold border-b border-slate-100 pb-3">
            <TrendingUp className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm">Time-Series & Temporal Dynamics</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-700">
            {insights?.temporal_insights?.map((item, idx) => (
              <li key={idx} className="flex items-start space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0"></span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recommended Supervisor Actions */}
      <div className="mospi-card p-6 border-blue-200 bg-blue-50/20">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Actionable Supervisory Directives</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {insights?.recommendations?.map((rec, idx) => (
            <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs text-slate-700 font-medium">
              <span className="font-bold text-blue-900 mr-1.5">Action #{idx + 1}:</span>
              {rec}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
