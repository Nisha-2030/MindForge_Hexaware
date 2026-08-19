import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import SeverityBadge from '../components/common/SeverityBadge';
import Modal from '../components/common/Modal';
import {
  AlertTriangle,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  Layers,
  TrendingUp,
  User,
  MapPin,
  Check
} from 'lucide-react';

export default function RecordAnomaliesPage() {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Anomaly for Deep Dive Modal
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('CONFIRM ANOMALY');
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState(null);

  useEffect(() => {
    loadAnomalies();
  }, [severityFilter, stateFilter, statusFilter]);

  const loadAnomalies = async () => {
    try {
      setLoading(true);
      const res = await api.getAnomalies({
        severity: severityFilter,
        state: stateFilter,
        status: statusFilter
      });
      setAnomalies(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (anomaly) => {
    setSelectedAnomaly(anomaly);
    setReviewDecision(anomaly.status === 'REVIEW' ? 'CONFIRM ANOMALY' : anomaly.status);
    setReviewComment('');
    setReviewSuccessMsg(null);
  };

  const handleSubmitReview = async () => {
    if (!selectedAnomaly) return;
    setIsSubmittingReview(true);
    try {
      await api.reviewAnomaly(selectedAnomaly.id, reviewDecision, reviewComment || 'Supervisor verification complete.');
      setReviewSuccessMsg(`Decision '${reviewDecision}' recorded in immutable audit log.`);
      
      // Update local state
      setAnomalies(prev => prev.map(a => a.id === selectedAnomaly.id ? { ...a, status: reviewDecision } : a));
      setSelectedAnomaly(prev => ({ ...prev, status: reviewDecision }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const filteredAnomalies = anomalies.filter(a => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.record_id.toLowerCase().includes(q) ||
      (a.enumerator_id && a.enumerator_id.toLowerCase().includes(q)) ||
      (a.primary_reason && a.primary_reason.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Record-Level Scrutiny</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Flagged Survey Inconsistencies & Anomalies</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Detailed breakdown of statistical outliers, rule violations, and machine learning detections.
          </p>
        </div>
        <div className="flex items-center space-x-2 text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
          <span>Total Flagged:</span>
          <span className="font-bold text-slate-800">{anomalies.length} Records</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mospi-card p-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search Record ID, Enumerator..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Severity Filter */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Severity</option>
            <option value="HIGH">High Severity</option>
            <option value="MEDIUM">Medium Severity</option>
            <option value="LOW">Low Severity</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="REVIEW">Pending Review</option>
            <option value="CONFIRM ANOMALY">Confirmed Anomaly</option>
            <option value="MARK NORMAL">Marked Normal</option>
            <option value="NEEDS INVESTIGATION">Needs Investigation</option>
          </select>
        </div>
      </div>

      {/* Anomalies Data Grid */}
      <div className="mospi-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Record ID</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Enumerator</th>
                <th className="py-3.5 px-4">Risk Score</th>
                <th className="py-3.5 px-4">Severity</th>
                <th className="py-3.5 px-4">Primary Contradiction / Reason</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    Loading anomaly database...
                  </td>
                </tr>
              ) : filteredAnomalies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No matching anomalies found for the selected filters.
                  </td>
                </tr>
              ) : (
                filteredAnomalies.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-blue-900">{a.record_id}</td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{a.state || 'Maharashtra'}</div>
                      <div className="text-[10px] text-slate-400">{a.district || 'Mumbai'}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-semibold">{a.enumerator_id || 'ENUM_102'}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900">{a.risk_score}</span>
                      <span className="text-[10px] text-slate-400">/100</span>
                    </td>
                    <td className="py-3 px-4">
                      <SeverityBadge severity={a.severity} />
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate" title={a.primary_reason}>
                      {a.primary_reason}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        a.status === 'CONFIRM ANOMALY'
                          ? 'bg-rose-100 text-rose-800'
                          : a.status === 'MARK NORMAL'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenModal(a)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center space-x-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deep-Dive Inspection Modal */}
      <Modal
        isOpen={!!selectedAnomaly}
        onClose={() => setSelectedAnomaly(null)}
        title={`Audit Scrutiny: ${selectedAnomaly?.record_id}`}
        maxWidth="max-w-4xl"
      >
        {selectedAnomaly && (
          <div className="space-y-6 text-xs">
            {/* Top Risk & Trust Metric Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase">Risk Score</div>
                <div className="text-2xl font-bold text-rose-600 mt-0.5">{selectedAnomaly.risk_score} / 100</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase">Trust Index</div>
                <div className="text-2xl font-bold text-blue-600 mt-0.5">{selectedAnomaly.trust_score}%</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase">Severity Level</div>
                <div className="mt-1.5"><SeverityBadge severity={selectedAnomaly.severity} /></div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase">Review Status</div>
                <div className="text-xs font-bold text-slate-800 mt-1">{selectedAnomaly.status}</div>
              </div>
            </div>

            {/* AI Explanation & Supervisory Recommendation Box */}
            <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-blue-900 font-bold">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Explainable AI Diagnostic Evidence</span>
              </div>
              <p className="text-slate-700 leading-relaxed font-medium">
                {selectedAnomaly.ai_explanation || selectedAnomaly.primary_reason}
              </p>
            </div>

            {/* Multi-Signal Evidence Decomposition Grid */}
            <div>
              <h4 className="font-bold text-slate-800 mb-2 uppercase text-[11px] tracking-wider text-slate-400">
                Multi-Signal Component Breakdown
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-400">Rule Risk (30%)</div>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {selectedAnomaly.evidence_json?.breakdown?.rule_risk || 0}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-400">Hist. Norm (20%)</div>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {selectedAnomaly.evidence_json?.breakdown?.historical_risk || 0}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-400">ML Isolation (25%)</div>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {selectedAnomaly.evidence_json?.breakdown?.ml_risk || 0}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-400">Enum. Dev (15%)</div>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {selectedAnomaly.evidence_json?.breakdown?.enumerator_risk || 0}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] text-slate-400">Cluster/Temp (10%)</div>
                  <div className="text-base font-bold text-slate-800 mt-0.5">
                    {selectedAnomaly.evidence_json?.breakdown?.cluster_temporal_risk || 0}%
                  </div>
                </div>
              </div>
            </div>

            {/* Human Review Action Panel */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider text-slate-400">
                Supervisor Action & Audit Annotation
              </h4>

              {reviewSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center space-x-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{reviewSuccessMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setReviewDecision('CONFIRM ANOMALY')}
                  className={`p-2.5 rounded-xl font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                    reviewDecision === 'CONFIRM ANOMALY'
                      ? 'bg-rose-50 border-rose-600 text-rose-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Confirm Anomaly</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewDecision('MARK NORMAL')}
                  className={`p-2.5 rounded-xl font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                    reviewDecision === 'MARK NORMAL'
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Normal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewDecision('NEEDS INVESTIGATION')}
                  className={`p-2.5 rounded-xl font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                    reviewDecision === 'NEEDS INVESTIGATION'
                      ? 'bg-amber-50 border-amber-600 text-amber-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Needs Investigation</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Supervisor Audit Comments & Field Schedule Reference:
                </label>
                <textarea
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Enter specific audit remarks or instructions for field officer..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSubmitReview}
                  disabled={isSubmittingReview}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-colors disabled:opacity-50"
                >
                  {isSubmittingReview ? 'Recording Decision...' : 'Save Supervisor Decision'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
