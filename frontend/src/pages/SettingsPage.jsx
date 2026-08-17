import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Sliders,
  CheckCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  Cpu,
  Clock,
  Copy,
  Layers,
  Sparkles,
  Key
} from 'lucide-react';
import { surveyApi } from '../services/api';

export const SettingsPage = () => {
  const [settings, setSettings] = useState({
    duplicate_similarity_threshold: 0.85,
    anomaly_threshold: 70.0,
    fast_completion_threshold_seconds: 60.0,
    straight_line_threshold: 0.80,
    contamination_rate: 0.05,
    weight_rule_violation: 0.20,
    weight_ml_anomaly: 0.25,
    weight_duplicate: 0.20,
    weight_pattern: 0.15,
    weight_completion_time: 0.20,
    trusted_max_risk: 30.0,
    review_max_risk: 70.0,
    enable_gemini_explanations: true
  });

  const [toggles, setToggles] = useState({
    duplicate_detection: true,
    missing_value_detection: true,
    straight_line_detection: true,
    invalid_value_detection: true,
    outlier_detection: true,
    ml_anomaly_detection: true,
    completion_time_analysis: true,
    text_analysis: true
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await surveyApi.getSettings();
      setSettings((prev) => ({ ...prev, ...res.data }));
    } catch (err) {
      console.error("Error fetching settings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await surveyApi.updateSettings(settings);
      setSavedMsg('All scoring thresholds and weights updated successfully.');
      setTimeout(() => setSavedMsg(''), 3500);
    } catch (err) {
      console.error("Failed to update settings:", err);
      alert("Error updating settings: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Reset all validation parameters back to system defaults?")) return;
    setSaving(true);
    try {
      const res = await surveyApi.resetSettings();
      setSettings(res.data.settings);
      setSavedMsg('Settings reset to default values.');
      setTimeout(() => setSavedMsg(''), 3500);
    } catch (err) {
      console.error("Failed to reset settings:", err);
    } finally {
      setSaving(false);
    }
  };

  const totalWeights = (
    (parseFloat(settings.weight_rule_violation) || 0) +
    (parseFloat(settings.weight_ml_anomaly) || 0) +
    (parseFloat(settings.weight_duplicate) || 0) +
    (parseFloat(settings.weight_pattern) || 0) +
    (parseFloat(settings.weight_completion_time) || 0)
  ).toFixed(2);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Validation Engine & Scoring Settings</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Calibrate algorithmic anomaly thresholds, straight-line mode tolerances, and multi-signal risk weights.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            disabled={saving}
            className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold shadow-soft transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition-colors flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* 1. Validation Checks Toggles */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldCheck className="w-4 h-4 text-brand-600" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            1. Active Validation Sub-Systems
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.entries({
            duplicate_detection: "Duplicate & Near-Duplicate Matching",
            missing_value_detection: "Missing Value & Empty Cell Checking",
            straight_line_detection: "Straight-Line & Repetitive Pattern Analysis",
            invalid_value_detection: "Invalid Value & Range Bounds Validation",
            outlier_detection: "Statistical IQR & Z-Score Outlier Flagging",
            ml_anomaly_detection: "Scikit-Learn Isolation Forest Anomaly Modeling",
            completion_time_analysis: "Completion-Time & Duration Anomaly Engine",
            text_analysis: "TF-IDF Text Similarity & Feedback Inspection"
          }).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer hover:bg-slate-100/60 transition-colors">
              <span className="text-xs font-bold text-slate-800">{label}</span>
              <input
                type="checkbox"
                checked={toggles[key]}
                onChange={() => setToggles({ ...toggles, [key]: !toggles[key] })}
                className="w-4 h-4 text-brand-600 rounded focus:ring-brand-500"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 2. Algorithmic Thresholds */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sliders className="w-4 h-4 text-brand-600" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            2. Anomaly Scoring Thresholds
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Duplicate Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Duplicate Cosine Similarity Threshold</span>
              <span className="text-brand-600">{Math.round(settings.duplicate_similarity_threshold * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.0"
              step="0.01"
              value={settings.duplicate_similarity_threshold}
              onChange={(e) => setSettings({ ...settings, duplicate_similarity_threshold: parseFloat(e.target.value) })}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-600"
            />
            <p className="text-[11px] text-slate-400">Default: 85%. Submissions with cosine similarity above this are flagged as duplicates.</p>
          </div>

          {/* Anomaly Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Isolation Forest Anomaly Threshold</span>
              <span className="text-brand-600">{settings.anomaly_threshold}%</span>
            </div>
            <input
              type="range"
              min="40"
              max="95"
              step="1"
              value={settings.anomaly_threshold}
              onChange={(e) => setSettings({ ...settings, anomaly_threshold: parseFloat(e.target.value) })}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-600"
            />
            <p className="text-[11px] text-slate-400">Default: 70%. Normalized outlier risk score boundary.</p>
          </div>

          {/* Straight-line Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Straight-Line Pattern Ratio Threshold</span>
              <span className="text-brand-600">{Math.round(settings.straight_line_threshold * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.0"
              step="0.05"
              value={settings.straight_line_threshold}
              onChange={(e) => setSettings({ ...settings, straight_line_threshold: parseFloat(e.target.value) })}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-600"
            />
            <p className="text-[11px] text-slate-400">Default: 80%. Flags respondents answering 80%+ identical Likert ratings.</p>
          </div>

          {/* Fast completion duration */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Fast Completion Minimum Threshold</span>
              <span className="text-brand-600">{settings.fast_completion_threshold_seconds}s</span>
            </div>
            <input
              type="range"
              min="10"
              max="300"
              step="5"
              value={settings.fast_completion_threshold_seconds}
              onChange={(e) => setSettings({ ...settings, fast_completion_threshold_seconds: parseFloat(e.target.value) })}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-600"
            />
            <p className="text-[11px] text-slate-400">Default: 60 seconds. Responses under this limit are flagged for speed run review.</p>
          </div>
        </div>
      </div>

      {/* 3. Transparent Weighted Risk Formula */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-brand-600" />
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              3. Transparent Composite Risk Weights (Sum: {totalWeights})
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">Rule Violations</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={settings.weight_rule_violation}
              onChange={(e) => setSettings({ ...settings, weight_rule_violation: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 text-xs border rounded bg-white text-center font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400 block text-center">Default: 0.20</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">ML Anomaly</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={settings.weight_ml_anomaly}
              onChange={(e) => setSettings({ ...settings, weight_ml_anomaly: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 text-xs border rounded bg-white text-center font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400 block text-center">Default: 0.25</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">Duplicates</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={settings.weight_duplicate}
              onChange={(e) => setSettings({ ...settings, weight_duplicate: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 text-xs border rounded bg-white text-center font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400 block text-center">Default: 0.20</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">Straight-Line</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={settings.weight_pattern}
              onChange={(e) => setSettings({ ...settings, weight_pattern: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 text-xs border rounded bg-white text-center font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400 block text-center">Default: 0.15</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">Completion Time</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={settings.weight_completion_time}
              onChange={(e) => setSettings({ ...settings, weight_completion_time: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 text-xs border rounded bg-white text-center font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400 block text-center">Default: 0.20</span>
          </div>
        </div>
      </div>

      {/* 4. Risk Classification Buckets */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Layers className="w-4 h-4 text-brand-600" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            4. Risk Classification Thresholds
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 text-center">
            <span className="text-xs font-black text-emerald-800 uppercase tracking-wider">TRUSTED TIER</span>
            <div className="text-xl font-extrabold text-emerald-900 mt-1">0 — 30 Risk</div>
            <p className="text-[11px] text-emerald-700 mt-1">Validated reliable submissions</p>
          </div>

          <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-200 text-center">
            <span className="text-xs font-black text-amber-800 uppercase tracking-wider">NEEDS REVIEW</span>
            <div className="text-xl font-extrabold text-amber-900 mt-1">31 — 70 Risk</div>
            <p className="text-[11px] text-amber-700 mt-1">Triage and verify anomalies</p>
          </div>

          <div className="p-4 bg-rose-50/60 rounded-2xl border border-rose-200 text-center">
            <span className="text-xs font-black text-rose-800 uppercase tracking-wider">SUSPICIOUS TIER</span>
            <div className="text-xl font-extrabold text-rose-900 mt-1">71 — 100 Risk</div>
            <p className="text-[11px] text-rose-700 mt-1">High composite divergence</p>
          </div>
        </div>
      </div>
    </div>
  );
};
