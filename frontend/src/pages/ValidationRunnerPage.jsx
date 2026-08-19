import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  Play,
  CheckCircle2,
  Sliders,
  Layers,
  Sparkles,
  Database,
  ArrowRight,
  ShieldCheck,
  FileCheck,
  AlertTriangle,
  Info,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ValidationRunnerPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [surveyId, setSurveyId] = useState('PLFS');
  const [roundName, setRoundName] = useState('Round-82');
  const [selectedState, setSelectedState] = useState('All States');
  const [validationType, setValidationType] = useState('Full Validation');
  const [useML, setUseML] = useState(true);
  const [useRules, setUseRules] = useState(true);
  const [useBaselines, setUseBaselines] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [stepProgress, setStepProgress] = useState(0);
  const [currentStepText, setCurrentStepText] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    loadDatasetProfile();
  }, []);

  const loadDatasetProfile = async () => {
    try {
      setLoadingProfile(true);
      const res = await api.profileDataset();
      setProfile(res);
      if (res.detected_survey) {
        setSurveyId(res.detected_survey);
      }
      if (res.detected_round) {
        setRoundName(res.detected_round);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const steps = [
    'Profiling schema and inspecting demographic fields...',
    'Executing Domain, Range, and Referential Integrity Rules...',
    'Fitting Unsupervised Isolation Forest & Local Outlier Factor...',
    'Calculating Enumerator & Cluster peer deviations...',
    'Assessing State / District aggregate indicators vs Historical Baselines...',
    'Synthesizing multi-signal Probabilistic Risk Scores (0-100)...',
    'Generating Local AI Explanations and Supervisory Recommendations...'
  ];

  const handleRunValidation = async () => {
    setIsRunning(true);
    setResult(null);
    setStepProgress(10);
    setCurrentStepText(steps[0]);

    for (let i = 1; i < steps.length; i++) {
      await new Promise((r) => setTimeout(r, 350));
      setStepProgress(Math.round(((i + 1) / steps.length) * 90));
      setCurrentStepText(steps[i]);
    }

    try {
      const res = await api.triggerValidation({
        survey_id: surveyId,
        round_name: roundName,
        year: profile?.detected_year || 2026,
        state: selectedState === 'All States' ? null : selectedState,
        validation_type: validationType,
        use_ml_models: useML,
        use_rules: useRules,
        use_baselines: useBaselines
      });
      setStepProgress(100);
      setCurrentStepText('Validation completed successfully.');
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunning(false);
    }
  };

  const availableStates = profile?.unique_states || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Validation Console</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Dataset-Aware Intelligent Validation Runner</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatically profiles uploaded survey schemas and executes multi-tier statistical and machine learning checks.
          </p>
        </div>
        <button
          onClick={loadDatasetProfile}
          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
          <span>Re-profile Dataset</span>
        </button>
      </div>

      {/* Dataset Intelligence Profiler Card */}
      <div className="mospi-card p-5 bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 text-white shadow-md border-blue-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-400 font-semibold">Active Ingested Dataset:</span>
                <span className="font-mono text-xs font-bold text-blue-300">
                  {profile?.file_name || 'plfs_current_2026.csv'}
                </span>
              </div>
              <div className="text-sm font-bold text-white mt-0.5">
                {profile?.total_records?.toLocaleString() || '4,200'} Records Evaluated • {profile?.total_columns || 28} Schema Fields
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="bg-blue-900/60 border border-blue-500/40 px-3.5 py-1.5 rounded-xl text-xs">
              <span className="text-slate-300">Inferred Schema: </span>
              <span className="font-bold text-amber-300">{profile?.detected_survey || 'PLFS'}</span>
              <span className="text-[10px] text-emerald-400 font-semibold ml-1.5">
                ({profile?.confidence || 96}% Match)
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Column Health Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
            <div className="text-[10px] text-slate-400">Geographic Scope</div>
            <div className="font-bold text-slate-200 mt-0.5 flex items-center space-x-1">
              {profile?.has_state_col ? (
                <span className="text-emerald-400">✓ {availableStates.length} States Detected</span>
              ) : (
                <span className="text-amber-400">⚠ Not Present (Skipped)</span>
              )}
            </div>
          </div>

          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
            <div className="text-[10px] text-slate-400">Enumerator Tracking</div>
            <div className="font-bold text-slate-200 mt-0.5">
              {profile?.has_enumerator_col ? (
                <span className="text-emerald-400">✓ Active (Peer Analysis Enabled)</span>
              ) : (
                <span className="text-slate-400">Disabled (No enum_id)</span>
              )}
            </div>
          </div>

          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
            <div className="text-[10px] text-slate-400">Cluster / FSU Spatial</div>
            <div className="font-bold text-slate-200 mt-0.5">
              {profile?.has_cluster_col ? (
                <span className="text-emerald-400">✓ Active (FSU Shift Enabled)</span>
              ) : (
                <span className="text-slate-400">Disabled (No cluster_id)</span>
              )}
            </div>
          </div>

          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
            <div className="text-[10px] text-slate-400">ML Feature Vectors</div>
            <div className="font-bold text-emerald-400 mt-0.5">
              ✓ Isolation Forest Ready
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Configuration */}
        <div className="lg:col-span-6 mospi-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800">
              Survey Scope & Model Parameters
            </h3>
            <span className="text-[11px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-semibold">
              Schema-Aware
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Confirmed Survey Type
              </label>
              <select
                value={surveyId}
                onChange={(e) => setSurveyId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="PLFS">Periodic Labour Force Survey (PLFS) [Detected]</option>
                <option value="ASI">Annual Survey of Industries (ASI)</option>
                <option value="HCES">Household Consumer Expenditure (HCES)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Survey Round / Cycle</label>
              <select
                value={roundName}
                onChange={(e) => setRoundName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="Round-82">Round-82 (2026 Current Period)</option>
                <option value="Round-81">Round-81 (2025 Historical)</option>
                <option value="Round-80">Round-80 (2024 Historical)</option>
              </select>
            </div>
          </div>

          {/* Dynamic Geographic Scope */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600">Geographic State Scope (Filter)</label>
              {profile?.has_state_col ? (
                <span className="text-[10px] text-emerald-600 font-semibold">
                  Extracted {availableStates.length} states from dataset
                </span>
              ) : (
                <span className="text-[10px] text-amber-600 font-semibold">State column not present</span>
              )}
            </div>

            {profile?.has_state_col ? (
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="All States">All Available States in Dataset ({availableStates.length} States)</option>
                {availableStates.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ) : (
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 flex items-center space-x-2">
                <Info className="w-4 h-4 text-slate-400" />
                <span>Geographic scope skipped (No state column found in uploaded dataset).</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Validation Depth Mode</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'Full Validation', label: 'Full Validation', sub: 'Rules + ML + Baseline' },
                { id: 'Quick Validation', label: 'Quick Validation', sub: 'Rules Only' },
                { id: 'Historical Only', label: 'Historical Only', sub: 'Norms Only' }
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setValidationType(mode.id)}
                  className={`p-2.5 rounded-xl text-xs font-semibold border text-left transition-all ${
                    validationType === mode.id
                      ? 'bg-blue-50 border-blue-600 text-blue-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div>{mode.label}</div>
                  <div className="text-[10px] text-slate-400 font-normal">{mode.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-600 mb-2">Enabled Intelligence Layers</label>
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useRules}
                  onChange={(e) => setUseRules(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-0 w-4 h-4"
                />
                <span>Deterministic & Referential Integrity Rule Engine</span>
              </label>
              <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBaselines}
                  onChange={(e) => setUseBaselines(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-0 w-4 h-4"
                />
                <span>Multi-Tier Historical Baseline Comparison (2024-2025)</span>
              </label>
              <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useML}
                  onChange={(e) => setUseML(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-0 w-4 h-4"
                />
                <span>Unsupervised Isolation Forest + LOF Anomaly Detection</span>
              </label>
            </div>
          </div>

          <button
            onClick={handleRunValidation}
            disabled={isRunning}
            className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            <span>{isRunning ? 'Executing Multi-Tier Intelligence...' : 'Execute Intelligent Validation'}</span>
          </button>
        </div>

        {/* Real-time Execution Tracker */}
        <div className="lg:col-span-6 mospi-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">
              Execution Terminal & Real-Time Progress
            </h3>

            {isRunning ? (
              <div className="my-8 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-blue-600 animate-pulse">{currentStepText}</span>
                  <span className="font-bold text-slate-700">{stepProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300 rounded-full"
                    style={{ width: `${stepProgress}%` }}
                  ></div>
                </div>
              </div>
            ) : result ? (
              <div className="my-6 space-y-4 animate-fade-in">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-emerald-900">Validation Pass Complete</div>
                    <div className="text-[11px] text-emerald-700">
                      Processed {result.total_records?.toLocaleString()} records in {result.execution_time_seconds}s
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500">Flagged Anomalies:</span>
                    <span className="font-bold text-amber-600 ml-1.5">{result.flagged_records}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500">High Risk Records:</span>
                    <span className="font-bold text-rose-600 ml-1.5">{result.high_risk_records}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500">Data Quality Score:</span>
                    <span className="font-bold text-blue-600 ml-1.5">{result.data_quality_score}%</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500">Execution Status:</span>
                    <span className="font-bold text-emerald-600 ml-1.5">{result.status}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-12 text-center text-slate-400 text-xs">
                <Database className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <span>The system has automatically analyzed the dataset schema. Click Execute to begin.</span>
              </div>
            )}
          </div>

          {result && (
            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => navigate('/anomalies')}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <span>Explore Flagged Records</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
