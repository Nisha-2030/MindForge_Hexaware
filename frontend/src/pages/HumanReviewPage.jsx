import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import SeverityBadge from '../components/common/SeverityBadge';
import {
  UserCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Clock,
  ShieldCheck,
  Send
} from 'lucide-react';

export default function HumanReviewPage() {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeItem, setActiveItem] = useState(null);
  const [decision, setDecision] = useState('CONFIRM ANOMALY');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState(null);

  useEffect(() => {
    loadPendingReviews();
  }, []);

  const loadPendingReviews = async () => {
    try {
      setLoading(true);
      const res = await api.getAnomalies({ status: 'ALL' });
      setAnomalies(res);
      if (res.length > 0) {
        setActiveItem(res[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDecision = async () => {
    if (!activeItem) return;
    setIsSubmitting(true);
    try {
      await api.reviewAnomaly(activeItem.id, decision, comment || 'Supervisor review recorded.');
      setSuccessNotice(`Record ${activeItem.record_id} successfully marked as ${decision}.`);
      
      // Update local state
      setAnomalies(prev => prev.map(a => a.id === activeItem.id ? { ...a, status: decision } : a));
      setActiveItem(prev => ({ ...prev, status: decision }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Supervisory Workflow</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Human-in-the-Loop Review Queue</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Field and Data Supervisors review, adjudicate, and annotate flagged statistical inconsistencies with mandatory audit trails.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Queue List */}
        <div className="lg:col-span-5 mospi-card p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Anomaly Work Queue ({anomalies.length})
            </h3>
          </div>

          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {loading ? (
              <div className="py-12 text-center text-slate-400 text-xs">Loading queue...</div>
            ) : anomalies.map((item) => {
              const isSelected = activeItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setActiveItem(item);
                    setDecision(item.status === 'REVIEW' ? 'CONFIRM ANOMALY' : item.status);
                    setComment('');
                    setSuccessNotice(null);
                  }}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-blue-50/80 border-blue-600 shadow-sm'
                      : 'bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{item.record_id}</span>
                    <SeverityBadge severity={item.severity} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 truncate">{item.primary_reason}</p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{item.state} • {item.enumerator_id}</span>
                    <span className="font-bold text-slate-600">Risk: {item.risk_score}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Adjudication Panel */}
        <div className="lg:col-span-7 mospi-card p-6 space-y-5">
          {activeItem ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Record: {activeItem.record_id}</h3>
                  <p className="text-xs text-slate-500">{activeItem.state}, {activeItem.district} • Enumerator: {activeItem.enumerator_id}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-500">Current Status:</span>
                  <span className="text-xs font-bold bg-slate-100 px-2.5 py-1 rounded-lg text-slate-800">
                    {activeItem.status}
                  </span>
                </div>
              </div>

              {/* Evidence Box */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Flagged Evidence & Contradiction</span>
                </div>
                <p className="text-slate-700 leading-relaxed font-medium">
                  {activeItem.ai_explanation || activeItem.primary_reason}
                </p>
              </div>

              {successNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successNotice}</span>
                </div>
              )}

              {/* Decision Selector */}
              <div className="space-y-2 text-xs">
                <label className="block font-bold text-slate-700 uppercase text-[11px] tracking-wider">
                  Select Adjudication Action
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('CONFIRM ANOMALY')}
                    className={`p-3 rounded-xl font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                      decision === 'CONFIRM ANOMALY'
                        ? 'bg-rose-50 border-rose-600 text-rose-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Confirm Anomaly</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('MARK NORMAL')}
                    className={`p-3 rounded-xl font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                      decision === 'MARK NORMAL'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mark Normal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('NEEDS INVESTIGATION')}
                    className={`p-3 rounded-xl font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                      decision === 'NEEDS INVESTIGATION'
                        ? 'bg-amber-50 border-amber-600 text-amber-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>Needs Investigation</span>
                  </button>
                </div>
              </div>

              {/* Comments Textarea */}
              <div className="text-xs">
                <label className="block font-semibold text-slate-700 mb-1">
                  Supervisor Audit Comments & Field Directives (Mandatory for Audit Trail):
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="e.g. Verified with primary field schedule. Inconsistency confirmed due to erroneous education code entry."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  onClick={handleApplyDecision}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center space-x-2 transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Recording Audit Entry...' : 'Submit Supervisor Decision'}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-slate-400 text-xs">
              Select an item from the queue on the left to begin adjudication.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
