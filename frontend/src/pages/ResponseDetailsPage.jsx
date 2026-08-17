import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileSearch,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Layers,
  Clock,
  Copy,
  Cpu,
  Activity,
  ArrowLeft,
  RefreshCw,
  Sliders,
  Check
} from 'lucide-react';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';
import { TrustGauge } from '../components/TrustGauge';
import { StatusBadge } from '../components/StatusBadge';
import { EvidenceBar } from '../components/EvidenceBar';

export const ResponseDetailsPage = () => {
  const { responseId: paramRespId } = useParams();
  const navigate = useNavigate();
  const { activeSurveyId, surveys } = useSurvey();

  const [responseId, setResponseId] = useState(paramRespId || 'R0851');
  const [responseDetail, setResponseDetail] = useState(null);
  const [allResponsesList, setAllResponsesList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');

  // Fetch quick response list for ID selector
  useEffect(() => {
    if (!activeSurveyId) return;
    surveyApi.getResponses(activeSurveyId, { limit: 150 }).then((res) => {
      const list = res.data.responses || [];
      setAllResponsesList(list);
      if (!paramRespId && list.length > 0) {
        // Pick the most suspicious response to showcase for demo
        const suspiciousOne = list.find((r) => r.status === 'SUSPICIOUS' || r.status === 'NEEDS REVIEW') || list[0];
        setResponseId(suspiciousOne.response_id);
      }
    }).catch(console.error);
  }, [activeSurveyId]);

  useEffect(() => {
    if (paramRespId) {
      setResponseId(paramRespId);
    }
  }, [paramRespId]);

  const loadResponseData = async (rId, refreshAi = false) => {
    if (!activeSurveyId || !rId) return;
    setLoading(true);
    setReviewSuccessMsg('');
    try {
      const res = await surveyApi.getResponseDetail(activeSurveyId, rId, refreshAi);
      setResponseDetail(res.data);
      if (res.data.review?.notes) {
        setReviewerNotes(res.data.review.notes);
      } else {
        setReviewerNotes('');
      }
    } catch (err) {
      console.error("Error loading response details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (responseId) {
      loadResponseData(responseId);
    }
  }, [responseId, activeSurveyId]);

  const handleRegenerateAi = async () => {
    setGeneratingAi(true);
    try {
      await loadResponseData(responseId, true);
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleReviewAction = async (decision) => {
    setReviewSubmitting(true);
    try {
      await surveyApi.submitReview(responseId, {
        decision,
        reviewer: "Lead Survey Auditor",
        notes: reviewerNotes
      });
      setReviewSuccessMsg(`Response marked as '${decision}' successfully.`);
      await loadResponseData(responseId);
    } catch (err) {
      console.error("Failed to submit review:", err);
      alert("Error submitting review: " + (err.response?.data?.detail || err.message));
    } finally {
      setReviewSubmitting(false);
    }
  };

  const ev = responseDetail?.evidence || {};
  const rawData = responseDetail?.original_data || {};

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn pb-20">
      {/* Top Breadcrumb & ID Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/responses')}
            className="p-2 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 text-slate-600 transition-colors shadow-soft"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 uppercase tracking-wider">
              <span>Deep Response Audit</span>
              <span>•</span>
              <span className="font-mono font-bold text-slate-800">{responseId}</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900">Explainable AI & Trust Evidence</h2>
          </div>
        </div>

        {/* Quick Response Switcher */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Select Response:</label>
          <select
            value={responseId}
            onChange={(e) => {
              setResponseId(e.target.value);
              navigate(`/details/${e.target.value}`);
            }}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 shadow-soft focus:ring-2 focus:ring-brand-500 outline-none"
          >
            {allResponsesList.map((r) => (
              <option key={r.response_id} value={r.response_id}>
                {r.response_id} — {r.status} (Trust {r.trust_score}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && !responseDetail ? (
        <div className="p-16 text-center text-slate-400 bg-white rounded-3xl border border-slate-200">
          <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin text-brand-500" />
          Loading response evidence telemetry...
        </div>
      ) : !responseDetail ? (
        <div className="p-16 text-center text-slate-400 bg-white rounded-3xl border border-slate-200">
          Response record not found.
        </div>
      ) : (
        <>
          {/* Main Top Hero Card: Gauges + Key Evidence Signals */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-soft p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Gauge & Status */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
              <TrustGauge score={responseDetail.trust_score} size={190} label="Trust Score" />
              <div className="mt-4 flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Status:</span>
                <StatusBadge status={responseDetail.status} size="md" />
              </div>
              <div className="mt-2 text-xs font-mono text-slate-500">
                Calculated Risk: <span className="font-bold text-rose-600">{responseDetail.risk_score}%</span>
              </div>
            </div>

            {/* Right: Multi-Signal Evidence Progress Bars */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-600" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Contributing Evidence Signals
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">Transparent algorithmic weights</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <EvidenceBar
                  label="TF-IDF Duplicate Match"
                  score={ev.duplicate_similarity_score || 0}
                  sublabel={ev.matched_response_id ? `Matched to ${ev.matched_response_id}` : 'Unique submission'}
                />
                <EvidenceBar
                  label="Isolation Forest ML Anomaly"
                  score={ev.anomaly_score || 0}
                  sublabel={ev.anomaly_reason || 'Multidimensional metric'}
                />
                <EvidenceBar
                  label="Completion Time Risk"
                  score={ev.completion_time_score || 0}
                  sublabel={ev.completion_time_seconds ? `${ev.completion_time_seconds.toFixed(0)}s total time` : 'Timing N/A'}
                />
                <EvidenceBar
                  label="Straight-Line Pattern Risk"
                  score={ev.pattern_score || 0}
                  sublabel={ev.straight_line_ratio ? `${ev.straight_line_ratio}% identical rating answers` : 'No pattern skew'}
                />
                <EvidenceBar
                  label="Deterministic Rule Violations"
                  score={ev.rule_score || 0}
                  sublabel={ev.rule_violations?.length ? `${ev.rule_violations.length} violations` : 'All rules passed'}
                />
                <EvidenceBar
                  label="Statistical Outlier Risk"
                  score={ev.statistical_outlier_fields?.length ? 80 : 0}
                  sublabel={ev.statistical_outlier_fields?.length ? `Outliers: ${ev.statistical_outlier_fields.join(', ')}` : 'Within standard bounds'}
                />
              </div>

              {/* Detected Issues Badges */}
              {ev.detected_issues && ev.detected_issues.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 mr-1">Flags:</span>
                  {ev.detected_issues.map((iss, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                      {iss}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Explainable AI Block: Why was this response flagged? */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-brand-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-600/30 border border-brand-500/40 rounded-xl text-brand-300">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Why Was This Response Flagged?</h3>
                  <p className="text-xs text-slate-400">Explainable AI synthesis powered by Gemini 2.5 Flash</p>
                </div>
              </div>

              <button
                onClick={handleRegenerateAi}
                disabled={generatingAi}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingAi ? 'animate-spin' : ''}`} />
                <span>{generatingAi ? 'Generating...' : 'Regenerate Explanation'}</span>
              </button>
            </div>

            {/* AI Narrative */}
            <div className="space-y-4 text-sm text-slate-200 leading-relaxed">
              <p className="font-medium bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
                {responseDetail.explanation || "This response was analyzed based on multiple data quality signals. Review the detailed contributing metrics above."}
              </p>

              {/* Main Reasons Bullet Points */}
              {responseDetail.main_reasons && responseDetail.main_reasons.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-brand-300 uppercase tracking-wider">Contributing Signal Breakdown:</span>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {responseDetail.main_reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 bg-slate-800/40 p-2.5 rounded-xl border border-slate-700/40 text-slate-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-400 mt-1.5 shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendation */}
              <div className="pt-2 flex items-center gap-2 text-xs text-amber-300 font-semibold">
                <span className="px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/20 uppercase tracking-wider text-[10px]">
                  Recommendation
                </span>
                <span>{responseDetail.recommendation || "Manual review recommended."}</span>
              </div>
            </div>
          </div>

          {/* Human-in-the-Loop Decision Console */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-soft p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Human-in-the-Loop Review</h3>
                <p className="text-xs text-slate-500">Record auditor decision. AI informs evidence, human makes the final decision.</p>
              </div>
              {responseDetail.review && (
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold">
                  Audited Decision: {responseDetail.review.decision}
                </span>
              )}
            </div>

            {reviewSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>{reviewSuccessMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Auditor Notes / Verification Rationalization
              </label>
              <textarea
                rows={2}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder="e.g. Reviewed timing and straight-line answers. Marked as suspicious due to speed run."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none bg-slate-50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => handleReviewAction('TRUSTED')}
                disabled={reviewSubmitting}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Mark Trusted</span>
              </button>

              <button
                onClick={() => handleReviewAction('NEEDS REVIEW')}
                disabled={reviewSubmitting}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Keep for Review</span>
              </button>

              <button
                onClick={() => handleReviewAction('INVALID')}
                disabled={reviewSubmitting}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Mark Invalid</span>
              </button>
            </div>
          </div>

          {/* Original Raw Response Answers Data Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-soft overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Original Survey Response Data Payload
                </h4>
              </div>
              <span className="text-xs text-slate-400 font-mono">{Object.keys(rawData).length} fields recorded</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 p-2">
              {Object.entries(rawData).map(([key, val], idx) => {
                // Highlight anomalous fields
                const isOutlier = (ev.statistical_outlier_fields || []).some((f) => f.includes(key));
                const isRuleViol = (ev.rule_violations || []).some((v) => v.includes(key));

                return (
                  <div
                    key={key}
                    className={`p-3.5 rounded-xl transition-colors m-1 ${
                      isRuleViol
                        ? 'bg-rose-50 border border-rose-200'
                        : isOutlier
                        ? 'bg-amber-50 border border-amber-200'
                        : 'bg-slate-50/70 border border-slate-100'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block truncate">
                      {key}
                    </span>
                    <span className="text-xs font-mono font-extrabold text-slate-900 mt-1 block truncate">
                      {val !== null && val !== undefined ? String(val) : <span className="text-slate-300 italic">null</span>}
                    </span>
                    {isRuleViol && (
                      <span className="text-[10px] text-rose-600 font-semibold block mt-0.5">Rule violation</span>
                    )}
                    {isOutlier && (
                      <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">Statistical outlier</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
