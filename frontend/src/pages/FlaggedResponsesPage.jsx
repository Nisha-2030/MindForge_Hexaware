import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ShieldAlert,
  AlertTriangle,
  Copy,
  Cpu,
  Activity,
  FileSearch,
  CheckCircle,
  Filter,
  Edit3,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';
import { KpiCard } from '../components/KpiCard';
import { StatusBadge } from '../components/StatusBadge';
import { ReviewModal } from '../components/ReviewModal';

const FLAGGED_FILTERS = [
  { id: 'ALL', label: 'All Flagged' },
  { id: 'Duplicate', label: 'Duplicates & Copies' },
  { id: 'Anomaly', label: 'ML Anomalies' },
  { id: 'Straight-line', label: 'Straight-line' },
  { id: 'Fast Completion', label: 'Speeders' },
  { id: 'Invalid Value', label: 'Rule Failures' },
];

export const FlaggedResponsesPage = () => {
  const navigate = useNavigate();
  const { activeSurveyId } = useSurvey();

  const [flaggedData, setFlaggedData] = useState([]);
  const [stats, setStats] = useState({});
  const [totalFlagged, setTotalFlagged] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);

  const [selectedResponseForReview, setSelectedResponseForReview] = useState(null);

  const fetchFlagged = async () => {
    if (!activeSurveyId) return;
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 20,
        issue: activeFilter !== 'ALL' ? activeFilter : undefined
      };
      const res = await surveyApi.getFlagged(activeSurveyId, params);
      setFlaggedData(res.data.responses || []);
      setStats(res.data.stats || {});
      setTotalFlagged(res.data.total_flagged || 0);
      setTotalPages(res.data.total_pages || 1);
    } catch (err) {
      console.error("Failed to load flagged responses:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlagged();
  }, [activeSurveyId, currentPage, activeFilter]);

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 uppercase tracking-wider mb-1">
          <span className="p-1 rounded-md bg-rose-50">Triage Queue</span>
          <span>•</span>
          <span>Action Required</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Flagged Response Triage Queue</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Review survey submissions identified with high composite risk, multi-feature divergence, or behavioral straight-lining.
        </p>
      </div>

      {/* Top 6 KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <KpiCard
          title="Total Flagged"
          value={totalFlagged.toLocaleString()}
          subtitle="Requires attention"
          icon={AlertOctagon}
          color="rose"
        />
        <KpiCard
          title="High Risk"
          value={(stats.high_risk || 0).toLocaleString()}
          subtitle="Score >= 70%"
          icon={ShieldAlert}
          color="red"
        />
        <KpiCard
          title="Medium Risk"
          value={(stats.medium_risk || 0).toLocaleString()}
          subtitle="Score 30-70%"
          icon={AlertTriangle}
          color="amber"
        />
        <KpiCard
          title="Duplicate Flags"
          value={(stats.duplicate_flags || 0).toLocaleString()}
          subtitle=">=85% match"
          icon={Copy}
          color="indigo"
        />
        <KpiCard
          title="ML Anomalies"
          value={(stats.ml_anomalies || 0).toLocaleString()}
          subtitle="Isolation Forest"
          icon={Cpu}
          color="purple"
        />
        <KpiCard
          title="Behavioral"
          value={(stats.behavioral_anomalies || 0).toLocaleString()}
          subtitle="Straight-line / Speed"
          icon={Activity}
          color="amber"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200">
        {FLAGGED_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => { setActiveFilter(f.id); setCurrentPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeFilter === f.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Flagged Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Response ID</th>
                <th className="px-4 py-3.5">Risk Score</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Top Reason</th>
                <th className="px-4 py-3.5">Detected Signals</th>
                <th className="px-4 py-3.5">Auditor Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Loading flagged responses...
                  </td>
                </tr>
              ) : flaggedData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-emerald-600 font-medium">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                    No flagged responses found for this filter. Dataset meets trust thresholds!
                  </td>
                </tr>
              ) : (
                flaggedData.map((resp) => {
                  const ev = resp.evidence || {};
                  const issues = ev.detected_issues || [];

                  return (
                    <tr
                      key={resp.response_id}
                      onClick={() => navigate(`/details/${resp.response_id}`)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 font-bold font-mono text-slate-900">
                        {resp.response_id}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`font-extrabold ${resp.risk_score >= 70 ? 'text-rose-600' : 'text-amber-600'}`}>
                            {resp.risk_score}%
                          </span>
                          <div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${resp.risk_score >= 70 ? 'bg-rose-500' : 'bg-amber-500'}`}
                              style={{ width: `${resp.risk_score}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={resp.status} size="sm" />
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800 max-w-xs truncate">
                        {resp.main_issue}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1 max-w-md">
                          {issues.slice(0, 2).map((iss, i) => (
                            <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-medium truncate max-w-[200px]">
                              {iss}
                            </span>
                          ))}
                          {issues.length > 2 && (
                            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px]">
                              +{issues.length - 2} more
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {resp.review ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                            <CheckCircle className="w-3 h-3 text-brand-600" />
                            Reviewed: {resp.review.decision}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Pending Review</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedResponseForReview(resp)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition-colors"
                            title="Triage Decision"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => navigate(`/details/${resp.response_id}`)}
                            className="px-2.5 py-1 text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <FileSearch className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Page <strong className="text-slate-800">{currentPage}</strong> of <strong className="text-slate-800">{totalPages}</strong></span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {selectedResponseForReview && (
        <ReviewModal
          isOpen={!!selectedResponseForReview}
          onClose={() => setSelectedResponseForReview(null)}
          responseId={selectedResponseForReview.response_id}
          currentStatus={selectedResponseForReview.status}
          onReviewSubmitted={() => fetchFlagged()}
        />
      )}
    </div>
  );
};
