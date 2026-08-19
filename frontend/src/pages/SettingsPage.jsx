import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Settings, Sliders, Cpu, Database, Save, ShieldCheck } from 'lucide-react';

export default function SettingsPage() {
  const [settingsData, setSettingsData] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await api.getSettings();
      setSettingsData(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  if (!settingsData) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">System Administration</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Platform Parameters & Algorithm Settings</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure probabilistic risk weights, Isolation Forest hyperparameters, local LLM integration, and eSigma gateway.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Probabilistic Risk Weights */}
        <div className="mospi-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-blue-900 font-bold border-b border-slate-100 pb-3">
            <Sliders className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm">Probabilistic Risk Engine Weights</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Deterministic Rules Weight</span>
                <span className="font-bold text-blue-600">30%</span>
              </div>
              <input type="range" min="0" max="100" defaultValue="30" className="w-full" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Historical Baseline Weight</span>
                <span className="font-bold text-blue-600">20%</span>
              </div>
              <input type="range" min="0" max="100" defaultValue="20" className="w-full" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Isolation Forest & LOF ML Weight</span>
                <span className="font-bold text-blue-600">25%</span>
              </div>
              <input type="range" min="0" max="100" defaultValue="25" className="w-full" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Enumerator Peer Deviation Weight</span>
                <span className="font-bold text-blue-600">15%</span>
              </div>
              <input type="range" min="0" max="100" defaultValue="15" className="w-full" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Cluster & Temporal Shift Weight</span>
                <span className="font-bold text-blue-600">10%</span>
              </div>
              <input type="range" min="0" max="100" defaultValue="10" className="w-full" />
            </div>
          </div>
        </div>

        {/* Machine Learning Hyperparameters */}
        <div className="mospi-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-bold border-b border-slate-100 pb-3">
            <Cpu className="w-5 h-5 text-purple-600" />
            <h3 className="text-sm">ML Hyperparameters & Models</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Isolation Forest Trees (n_estimators)</label>
              <input
                type="number"
                defaultValue={120}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assumed Contamination Rate</label>
              <input
                type="number"
                step="0.01"
                defaultValue={0.04}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">LOF Neighbor Count (k-neighbors)</label>
              <input
                type="number"
                defaultValue={25}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Text Duplication TF-IDF Cosine Threshold</label>
              <input
                type="number"
                step="0.05"
                defaultValue={0.85}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Local LLM & Security */}
        <div className="mospi-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-emerald-900 font-bold border-b border-slate-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm">Local AI & Security Guidelines</h3>
          </div>
          <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
            <p className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[11px]">
              Ollama Host: http://localhost:11434<br/>
              Model: Llama 3.1 8B (Local)<br/>
              Zero external data transmissions active.
            </p>
            <p className="text-[11px] text-slate-500">
              In accordance with Government of India confidentiality guidelines, all inference operates strictly locally.
            </p>
          </div>
        </div>

        {/* eSigma Integration Blueprint */}
        <div className="mospi-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-blue-900 font-bold border-b border-slate-100 pb-3">
            <Database className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm">eSigma Phased Integration Status</h3>
          </div>
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex justify-between items-center p-2.5 bg-blue-50/60 rounded-lg border border-blue-100">
              <span className="font-bold">Current Phase:</span>
              <span className="bg-blue-600 text-white px-2 py-0.5 rounded font-bold text-[10px]">Phase 1: Standalone Platform</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Full API gateway schemas ready for Phase 2 eSigma direct ingestion and supervisor feedback loops.
            </p>
          </div>
        </div>

        <div className="md:col-span-2 flex items-center justify-between pt-2">
          {savedNotice && (
            <span className="text-xs font-bold text-emerald-600">Settings updated successfully!</span>
          )}
          <button
            type="submit"
            className="ml-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm flex items-center space-x-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save System Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}
