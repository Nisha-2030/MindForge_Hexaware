import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  RefreshCw,
  HeartPulse,
  TrendingUp,
  AlertTriangle,
  Layers,
  Lightbulb,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';

export const AiInsightsPage = () => {
  const { activeSurveyId, activeSurvey } = useSurvey();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInsights = async (forceRefresh = false) => {
    if (!activeSurveyId) return;
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await surveyApi.getInsights(activeSurveyId, forceRefresh);
      setInsights(res.data);
    } catch (err) {
      console.error("Error fetching AI insights:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInsights(false);
  }, [activeSurveyId]);

  const health = insights?.survey_health || 'GOOD';
  const healthScore = insights?.health_score || activeSurvey?.summary?.overall_trust_score || 85.0;

  const healthColor = {
    'EXCELLENT': { bg: 'bg-emerald-500', text: 'text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    'GOOD': { bg: 'bg-emerald-500', text: 'text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    'MODERATE': { bg: 'bg-amber-500', text: 'text-amber-700', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
    'CRITICAL': { bg: 'bg-rose-500', text: 'text-rose-700', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  }[health] || { bg: 'bg-brand-500', text: 'text-brand-700', badge: 'bg-brand-50 text-brand-700 border-brand-200' };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn pb-20">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 uppercase tracking-wider mb-1">
            <span className="p-1 rounded-md bg-brand-50">Natural Language AI</span>
            <span>•</span>
            <span>{insights?.model_used || 'Gemini 2.5 Flash / Fallback Engine'}</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">AI Survey Insights & Health Synthesis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated executive intelligence distilled from rule validations, Isolation Forest modeling, and pattern metrics.
          </p>
        </div>

        <button
          onClick={() => fetchInsights(true)}
          disabled={refreshing || loading}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-soft transition-colors flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing AI Insights...' : 'Regenerate Insights'}</span>
        </button>
      </div>

      {loading && !insights ? (
        <div className="p-16 text-center text-slate-400 bg-white rounded-3xl border border-slate-200">
          <Sparkles className="w-8 h-8 mx-auto mb-2 animate-bounce text-brand-500" />
          Distilling dataset intelligence...
        </div>
      ) : !insights ? (
        <div className="p-16 text-center text-slate-400 bg-white rounded-3xl border border-slate-200">
          No insights generated. Please run survey analysis first.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Section 1: Survey Health Hero Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-brand-50 text-brand-600 rounded-2xl">
                <HeartPulse className="w-8 h-8" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Survey Health Index</span>
                <div className="flex items-center gap-3 mt-1">
                  <h3 className="text-3xl font-black text-slate-900">{healthScore.toFixed(1)}%</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-black border ${healthColor.badge}`}>
                    {health} HEALTH
                  </span>
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-500 max-w-xs text-left sm:text-right">
              Generated: <span className="font-semibold text-slate-700">{insights.generated_at}</span>
              <br />
              Synthesized by: <span className="font-semibold text-brand-600">{insights.model_used}</span>
            </div>
          </div>

          {/* Section 2: Key Findings */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <TrendingUp className="w-4 h-4 text-brand-600" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                1. Executive Key Findings
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {insights.key_findings?.map((finding, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-xs font-medium text-slate-700 leading-relaxed">{finding}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Major Data Quality Issues */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                2. Major Data Quality Issues
              </h3>
            </div>
            <div className="space-y-2.5">
              {insights.major_data_quality_issues?.map((issue, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/80 flex items-start gap-3 text-xs text-amber-900">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span className="font-medium">{issue}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Suspicious Response Patterns */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Layers className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                3. Suspicious Behavioral Patterns
              </h3>
            </div>
            <div className="space-y-2.5">
              {insights.suspicious_response_patterns?.map((pattern, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200/80 flex items-start gap-3 text-xs text-purple-900">
                  <Sparkles className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span className="font-medium">{pattern}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Strategic Recommendations */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Lightbulb className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                4. Strategic Action Recommendations
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {insights.recommendations?.map((rec, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 flex flex-col justify-between text-xs text-emerald-950">
                  <div className="flex items-center gap-2 font-bold text-emerald-800 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Action Item #{idx + 1}</span>
                  </div>
                  <p className="font-medium mt-1 leading-relaxed">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
