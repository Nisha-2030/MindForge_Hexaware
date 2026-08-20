import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ArrowUpDown,
  FileSearch,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Edit3
} from 'lucide-react';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { ReviewModal } from '../components/ReviewModal';

const FILTERS = [
  { id: 'ALL', label: 'All Responses' },
  { id: 'TRUSTED', label: 'Trusted' },
  { id: 'NEEDS REVIEW', label: 'Needs Review' },
  { id: 'SUSPICIOUS', label: 'Suspicious' },
  { id: 'INVALID', label: 'Invalid' },
  { id: 'Duplicate', label: 'Duplicates' },
  { id: 'Anomaly', label: 'ML Anomalies' },
  { id: 'Fast Completion', label: 'Fast Speeders' },
  { id: 'Straight-line', label: 'Straight-line' },
];

export const ResponseAnalysisPage = () => {
  const navigate = useNavigate();
  const { activeSurveyId, activeSurvey } = useSurvey();

  const [responses, setResponses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Filters & Sorting
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('risk_score');
  const [sortDesc, setSortDesc] = useState(true);

  // Review Modal state
  const [selectedResponseForReview, setSelectedResponseForReview] = useState(null);

  const fetchResponses = async () => {
    if (!activeSurveyId) return;
    setLoading(true);
    try {
      const isStatus = ['TRUSTED', 'NEEDS REVIEW', 'SUSPICIOUS', 'INVALID'].includes(activeFilter);
      const isIssue = !isStatus && activeFilter !== 'ALL';

      const params = {
        page: currentPage,
        limit: 25,
        status: isStatus ? activeFilter : 'ALL',
        issue: isIssue ? activeFilter : 'ALL',
        search: searchQuery || undefined,
        sort_by: sortBy,
        sort_desc: sortDesc
      };

      const res = await surveyApi.getResponses(activeSurveyId, params);
      setResponses(res.data.responses || []);
      setTotalCount(res.data.total || 0);
      setTotalPages(res.data.total_pages || 1);
    } catch (err) {
      console.error("Failed to load survey responses:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResponses();
  }, [activeSurveyId, currentPage, activeFilter, sortBy, sortDesc]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchResponses();
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDesc(!sortDesc);
    } else {
      setSortBy(field);
      setSortDesc(true);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Response Analysis Table</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Search, sort, and inspect individual survey response trust evidence and ML anomaly signals.
          </p>
        </div>
        <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 shadow-soft">
          Showing <span className="font-bold text-brand-600">{responses.length}</span> of <span className="font-bold">{totalCount.toLocaleString()}</span> records
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => { setActiveFilter(f.id); setCurrentPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeFilter === f.id
                ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Search and Sort Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Response ID..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none bg-slate-50"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sort:</span>
          <button
            onClick={() => handleSort('risk_score')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1 ${
              sortBy === 'risk_score' ? 'bg-brand-50 border-brand-300 text-brand-700 font-bold' : 'border-slate-200 text-slate-600'
            }`}
          >
            Risk Score <ArrowUpDown className="w-3 h-3" />
          </button>
          <button
            onClick={() => handleSort('trust_score')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1 ${
              sortBy === 'trust_score' ? 'bg-brand-50 border-brand-300 text-brand-700 font-bold' : 'border-slate-200 text-slate-600'
            }`}
          >
            Trust Score <ArrowUpDown className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3">Response ID</th>
                <th className="px-4 py-3">Trust Score</th>
                <th className="px-4 py-3">Risk Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Main Issue</th>
                <th className="px-4 py-3">ML Anomaly</th>
                <th className="px-4 py-3">Duplicate %</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    Loading response dataset...
                  </td>
                </tr>
              ) : responses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    No responses matching the current filter criteria.
                  </td>
                </tr>
              ) : (
                responses.map((resp) => {
                  const ev = resp.evidence || {};
                  return (
                    <tr
                      key={resp.response_id}
                      onClick={() => navigate(`/details/${resp.response_id}`)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 font-bold font-mono text-slate-900">
                        {resp.response_id}
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-emerald-600">
                        {resp.trust_score}%
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${resp.risk_score > 70 ? 'text-rose-600' : resp.risk_score > 30 ? 'text-amber-600' : 'text-slate-600'}`}>
                            {resp.risk_score}%
                          </span>
                          <div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${resp.risk_score > 70 ? 'bg-rose-500' : resp.risk_score > 30 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${resp.risk_score}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={resp.status} size="sm" />
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 font-medium max-w-xs truncate">
                        {resp.main_issue || 'None'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">
                        {ev.anomaly_score ? `${ev.anomaly_score}%` : '0%'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">
                        {ev.duplicate_similarity_score ? `${ev.duplicate_similarity_score}%` : '0%'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {ev.completion_time_seconds ? `${ev.completion_time_seconds.toFixed(0)}s` : '--'}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedResponseForReview(resp)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition-colors"
                            title="Human Review Decision"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => navigate(`/details/${resp.response_id}`)}
                            className="px-2.5 py-1 text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <FileSearch className="w-3.5 h-3.5" />
                            <span>Details</span>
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

        {/* Pagination Bar */}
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
          onReviewSubmitted={() => fetchResponses()}
        />
      )}
    </div>
  );
};
