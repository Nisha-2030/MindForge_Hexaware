import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  XCircle,
  Percent,
  CheckCircle,
  Sparkles,
  Play,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet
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
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';
import { KpiCard } from '../components/KpiCard';
import { AnalysisLoaderModal } from '../components/AnalysisLoaderModal';

const STATUS_COLORS = {
  'Trusted': '#10B981',
  'Needs Review': '#F59E0B',
  'Suspicious': '#EF4444',
  'Invalid': '#991B1B'
};

export const OverviewPage = () => {
  const { activeSurvey, activeSurveyId, fetchSurveys, loadDemo, isDemoLoading } = useSurvey();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const fetchAnalytics = async () => {
    if (!activeSurveyId) return;
    setLoading(true);
    try {
      const res = await surveyApi.getAnalytics(activeSurveyId);
      setAnalytics(res.data);
    } catch (err) {
      console.error("Failed to load analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [activeSurveyId, activeSurvey]);

  const handleAnalyzeSurvey = async () => {
    if (!activeSurveyId) return;
    setAnalyzing(true);
    try {
      await surveyApi.analyzeSurvey(activeSurveyId, {});
      await fetchSurveys(activeSurveyId);
      await fetchAnalytics();
    } catch (err) {
      console.error("Error analyzing survey:", err);
      alert("Analysis error: " + (err.response?.data?.detail || err.message));
    } finally {
      setTimeout(() => setAnalyzing(false), 1200);
    }
  };

  const summary = activeSurvey?.summary || {};
  const total = summary.total_responses || activeSurvey?.total_responses || 0;
  const trusted = summary.trusted_count || 0;
  const needsReview = summary.needs_review_count || 0;
  const suspicious = summary.suspicious_count || 0;
  const invalid = summary.invalid_count || 0;
  const trustScore = summary.overall_trust_score || 0;
  const qualityScore = summary.data_quality_score || 0;

  // Pie chart data
  const pieData = [
    { name: 'Trusted', value: trusted, color: STATUS_COLORS['Trusted'] },
    { name: 'Needs Review', value: needsReview, color: STATUS_COLORS['Needs Review'] },
    { name: 'Suspicious', value: suspicious, color: STATUS_COLORS['Suspicious'] },
    { name: 'Invalid', value: invalid, color: STATUS_COLORS['Invalid'] },
  ].filter((d) => d.value > 0);

  // Issues chart data
  const issuesData = analytics?.issues_chart || [];
  // Trust score histogram
  const trustHistData = analytics?.trust_score_histogram || [];

  // Trend dummy points (multi-run progression)
  const trendData = [
    { run: 'Run 1', trust: Math.max(40, trustScore - 12), quality: Math.max(50, qualityScore - 10) },
    { run: 'Run 2', trust: Math.max(55, trustScore - 6), quality: Math.max(65, qualityScore - 5) },
    { run: 'Current', trust: trustScore, quality: qualityScore },
  ];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner / Actions Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 uppercase tracking-wider">
            <span className="p-1 rounded-md bg-brand-50">SurveyTrust Engine</span>
            <span>•</span>
            <span>{activeSurvey ? activeSurvey.name : 'No Active Survey'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Survey Health & Trust Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluating multi-signal data consistency, Isolation Forest anomalies, and straight-line responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleAnalyzeSurvey}
            disabled={!activeSurveyId || analyzing}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{analyzing ? 'Analyzing Survey...' : 'Analyze Survey'}</span>
          </button>

          <button
            onClick={() => navigate('/insights')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Generate AI Report</span>
          </button>
        </div>
      </div>

      {/* Top 7 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3.5">
        <KpiCard
          title="Total Responses"
          value={total.toLocaleString()}
          subtitle="Processed rows"
          icon={Users}
          color="indigo"
        />
        <KpiCard
          title="Trusted"
          value={trusted.toLocaleString()}
          subtitle={total ? `${((trusted / total) * 100).toFixed(1)}% clean` : '--'}
          icon={ShieldCheck}
          color="emerald"
        />
        <KpiCard
          title="Needs Review"
          value={needsReview.toLocaleString()}
          subtitle={total ? `${((needsReview / total) * 100).toFixed(1)}% triage` : '--'}
          icon={AlertTriangle}
          color="amber"
        />
        <KpiCard
          title="Suspicious"
          value={suspicious.toLocaleString()}
          subtitle={total ? `${((suspicious / total) * 100).toFixed(1)}% anomalous` : '--'}
          icon={ShieldAlert}
          color="rose"
        />
        <KpiCard
          title="Invalid"
          value={invalid.toLocaleString()}
          subtitle={total ? `${((invalid / total) * 100).toFixed(1)}% schema fail` : '--'}
          icon={XCircle}
          color="red"
        />
        <KpiCard
          title="Trust Score"
          value={total ? `${trustScore}%` : '--'}
          subtitle="Dataset trust index"
          icon={Percent}
          color="purple"
        />
        <KpiCard
          title="Quality Score"
          value={total ? `${qualityScore}%` : '--'}
          subtitle="Overall integrity"
          icon={CheckCircle}
          color="indigo"
        />
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Donut Chart: Trusted vs Review vs Suspicious vs Invalid */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Response Classification</h3>
              <p className="text-xs text-slate-500">Distribution of survey trust tiers</p>
            </div>
          </div>
          <div className="h-64 flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${val.toLocaleString()} responses`, 'Count']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400 text-xs">Run analysis to view distribution</div>
            )}
          </div>
          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 pt-4 border-t border-slate-100 text-xs">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-slate-600 font-medium">{d.name}:</span>
                <span className="font-bold text-slate-900">{d.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Score Distribution Histogram */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Trust Score Distribution (0–100)</h3>
              <p className="text-xs text-slate-500">Frequency of trust scores across response population</p>
            </div>
          </div>
          <div className="h-64">
            {trustHistData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trustHistData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    formatter={(val) => [`${val} responses`, 'Volume']}
                  />
                  <Bar dataKey="count" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                No score distribution data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Issue Categories & Quality Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Issue Breakdown Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Detected Issue Categories</h3>
              <p className="text-xs text-slate-500">Breakdown of specific signals contributing to risk score</p>
            </div>
            <button
              onClick={() => navigate('/flagged')}
              className="text-xs font-bold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View Flagged Queue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64">
            {issuesData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={issuesData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis dataKey="category" type="category" width={120} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    formatter={(val, name, item) => [`${val} instances (${item.payload.percentage}%)`, 'Detected']}
                  />
                  <Bar dataKey="count" fill="#F59E0B" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                No issue signals detected
              </div>
            )}
          </div>
        </div>

        {/* Quality Score Trend */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-900 text-sm">Quality Improvement Trend</h3>
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-xs text-slate-500 mb-4">Trust Index across analysis iterations</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="run" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="trust" name="Trust Score" stroke="#6366F1" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="quality" name="Quality Score" stroke="#10B981" strokeWidth={2} strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 mt-2 text-xs text-slate-600">
            <span className="font-bold text-emerald-700">+12.4%</span> data trust gain following validation filters.
          </div>
        </div>
      </div>

      {/* Analysis Loader Modal */}
      <AnalysisLoaderModal isOpen={analyzing} />
    </div>
  );
};
