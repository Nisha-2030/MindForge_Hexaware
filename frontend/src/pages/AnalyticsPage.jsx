import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Copy,
  Cpu,
  Layers,
  ArrowRight,
  ShieldCheck,
  FileDown
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';
import { KpiCard } from '../components/KpiCard';

export const AnalyticsPage = () => {
  const { activeSurveyId, activeSurvey } = useSurvey();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiReport, setAiReport] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  const fetchAnalytics = async () => {
    if (!activeSurveyId) return;
    setLoading(true);
    try {
      const res = await surveyApi.getAnalytics(activeSurveyId);
      setAnalytics(res.data);
    } catch (err) {
      console.error("Error fetching analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [activeSurveyId]);

  const handleGenerateReport = async () => {
    if (!activeSurveyId) return;
    setGeneratingReport(true);
    try {
      const res = await surveyApi.generateReport(activeSurveyId);
      setAiReport(res.data);
    } catch (err) {
      console.error("Failed to generate AI report:", err);
      alert("Error generating report: " + (err.response?.data?.detail || err.message));
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleDownloadJsonReport = async () => {
    if (!activeSurveyId) return;
    try {
      const res = await surveyApi.exportSurvey(activeSurveyId);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(res.data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `SurveyTrust_Report_${activeSurveyId}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error("Export error:", err);
    }
  };

  const metrics = analytics?.metrics || {};
  const beforeAfter = analytics?.before_vs_after || {};
  const qualityDist = analytics?.quality_distribution || [];
  const riskHist = analytics?.risk_score_histogram || [];
  const issuesChart = analytics?.issues_chart || [];
  const timeHist = analytics?.time_histogram || [];

  return (
    <div className="space-y-8 animate-fadeIn pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Analytics & Deep Quality Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical metrics, behavioral timing distributions, and AI executive report synthesis.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleGenerateReport}
            disabled={generatingReport}
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition-colors flex items-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{generatingReport ? 'Generating Report...' : 'Generate AI Report'}</span>
          </button>

          <button
            onClick={handleDownloadJsonReport}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold shadow-soft transition-colors flex items-center gap-2"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report (JSON)</span>
          </button>
        </div>
      </div>

      {/* Top 6 Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <KpiCard
          title="Duplicate Rate"
          value={metrics.duplicate_pct !== undefined ? `${metrics.duplicate_pct}%` : '--'}
          subtitle="Identical & near copies"
          icon={Copy}
          color="indigo"
        />
        <KpiCard
          title="Anomaly Rate"
          value={metrics.anomaly_pct !== undefined ? `${metrics.anomaly_pct}%` : '--'}
          subtitle="Isolation Forest"
          icon={Cpu}
          color="purple"
        />
        <KpiCard
          title="Missing Data"
          value={metrics.missing_pct !== undefined ? `${metrics.missing_pct}%` : '--'}
          subtitle="Empty required cells"
          icon={AlertTriangle}
          color="amber"
        />
        <KpiCard
          title="Invalid Values"
          value={metrics.invalid_pct !== undefined ? `${metrics.invalid_pct}%` : '--'}
          subtitle="Out-of-range ratings"
          icon={AlertTriangle}
          color="rose"
        />
        <KpiCard
          title="Median Duration"
          value={metrics.median_completion_time_sec ? `${metrics.median_completion_time_sec}s` : '--'}
          subtitle={`Avg: ${metrics.avg_completion_time_sec || '--'}s`}
          icon={Clock}
          color="indigo"
        />
        <KpiCard
          title="Straight-Line %"
          value={metrics.straight_line_pct !== undefined ? `${metrics.straight_line_pct}%` : '--'}
          subtitle="Zero-variance responses"
          icon={Layers}
          color="amber"
        />
      </div>

      {/* Before vs After Validation Comparison Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-5 h-5 text-brand-600" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            Before vs. After Validation Comparison
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Before */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Before Validation (Raw Data)</span>
            <div className="mt-2 text-3xl font-black text-slate-900">
              {(beforeAfter.before?.total_unvalidated || 0).toLocaleString()} <span className="text-sm font-medium text-slate-500">responses</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Raw survey collection without fraud detection, duplicate filtering, or speed checking.
            </p>
            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-rose-600 font-bold">Unchecked Hidden Risk:</span>
              <span className="font-extrabold text-rose-700">{beforeAfter.before?.hidden_risk_pct || 0}%</span>
            </div>
          </div>

          {/* After */}
          <div className="p-5 rounded-2xl bg-brand-50/50 border border-brand-200">
            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">After SurveyTrust AI Validation</span>
            <div className="mt-2 text-3xl font-black text-brand-900">
              {(beforeAfter.after?.trusted || 0).toLocaleString()} <span className="text-sm font-bold text-emerald-600">High Trust Validated</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-brand-200 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Review Queue:</span>
                <span className="font-bold text-amber-700">{beforeAfter.after?.needs_review || 0}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Suspicious:</span>
                <span className="font-bold text-rose-700">{beforeAfter.after?.suspicious || 0}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Invalid:</span>
                <span className="font-bold text-red-900">{beforeAfter.after?.invalid || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Score Histogram */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
          <div className="mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Risk Score Histogram</h3>
            <p className="text-xs text-slate-500">Distribution of calculated risk scores (0-100)</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskHist}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Completion Time Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
          <div className="mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Completion Time Distribution</h3>
            <p className="text-xs text-slate-500">Respondent duration brackets (Speeders vs Normal)</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeHist}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="bracket" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Generated AI Executive Report View */}
      {aiReport && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-elevated space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-brand-50 text-brand-600 rounded-xl">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Executive AI Survey Validation Report</h3>
                <p className="text-xs text-slate-500">{aiReport.survey_name} • Generated: {aiReport.generated_at}</p>
              </div>
            </div>
            <button
              onClick={handleDownloadJsonReport}
              className="px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>

          <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
            <div>
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-1">Executive Summary</h4>
              <p className="p-4 bg-slate-50 rounded-xl border border-slate-100">{aiReport.executive_summary}</p>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-1">Methodology Overview</h4>
              <p className="p-4 bg-slate-50 rounded-xl border border-slate-100">{aiReport.methodology_overview}</p>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2">Critical Survey Findings</h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {aiReport.critical_findings?.map((f, i) => (
                  <li key={i} className="p-3 bg-rose-50/60 border border-rose-100 rounded-xl text-rose-900 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2">Strategic Actionable Recommendations</h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {aiReport.actionable_recommendations?.map((r, i) => (
                  <li key={i} className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl text-emerald-900 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
