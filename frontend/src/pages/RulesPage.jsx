import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Plus,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  ToggleLeft,
  ToggleRight,
  CheckCircle,
  Layers,
  Sparkles
} from 'lucide-react';
import { useSurvey } from '../context/SurveyContext';
import { surveyApi } from '../services/api';
import { KpiCard } from '../components/KpiCard';
import { CreateRuleModal } from '../components/CreateRuleModal';

export const RulesPage = () => {
  const { activeSurvey } = useSurvey();
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await surveyApi.getRules();
      setRules(res.data || []);
    } catch (err) {
      console.error("Error fetching rules:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleToggleStatus = async (rule) => {
    try {
      await surveyApi.updateRule(rule.rule_id, {
        status: !rule.status
      });
      fetchRules();
    } catch (err) {
      console.error("Failed to toggle rule:", err);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    if (!window.confirm("Are you sure you want to remove this validation rule?")) return;
    try {
      await surveyApi.deleteRule(ruleId);
      fetchRules();
    } catch (err) {
      console.error("Failed to delete rule:", err);
    }
  };

  const totalRules = rules.length;
  const activeCount = rules.filter((r) => r.status).length;
  const errorCount = rules.filter((r) => r.severity === 'Error').length;
  const warningCount = rules.filter((r) => r.severity === 'Warning').length;
  const qualityScore = activeSurvey?.summary?.data_quality_score || 89;

  const availableColumns = activeSurvey?.columns || ['respondent_age', 'q1_satisfaction', 'completion_time_seconds', 'gender', 'education', 'employment_status'];

  return (
    <div className="space-y-6 animate-fadeIn pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Data Quality Rules Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure deterministic data constraints, permissible ranges, and schema validation thresholds.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Rule</span>
        </button>
      </div>

      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <KpiCard
          title="Total Rules"
          value={totalRules}
          subtitle="Configured constraints"
          icon={Sliders}
          color="indigo"
        />
        <KpiCard
          title="Active Rules"
          value={activeCount}
          subtitle={`${Math.round((activeCount / (totalRules || 1)) * 100)}% enabled`}
          icon={CheckCircle}
          color="emerald"
        />
        <KpiCard
          title="Error Rules"
          value={errorCount}
          subtitle="Hard rejection constraints"
          icon={XCircle}
          color="rose"
        />
        <KpiCard
          title="Warning Rules"
          value={warningCount}
          subtitle="Risk penalties"
          icon={AlertTriangle}
          color="amber"
        />
        <KpiCard
          title="Data Quality"
          value={`${qualityScore}%`}
          subtitle="Engine compliance"
          icon={ShieldCheck}
          color="purple"
        />
      </div>

      {/* Rules Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Active Validation Constraints Matrix
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">{activeCount} active of {totalRules} total</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Rule Name</th>
                <th className="px-4 py-3.5">Target Column</th>
                <th className="px-4 py-3.5">Rule Type</th>
                <th className="px-4 py-3.5">Condition Expression</th>
                <th className="px-4 py-3.5">Severity</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Loading quality rules matrix...
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    No rules configured yet. Click "Create New Rule" to add custom checks.
                  </td>
                </tr>
              ) : (
                rules.map((rule) => (
                  <tr key={rule.rule_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {rule.name}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-700">
                      {rule.column}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {rule.rule_type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-800">
                      {rule.condition}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        rule.severity === 'Error'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {rule.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => handleToggleStatus(rule)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                          rule.status
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${rule.status ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        <span>{rule.status ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleDeleteRule(rule.rule_id)}
                        className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                        title="Delete Rule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Rule Modal */}
      <CreateRuleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onRuleCreated={() => fetchRules()}
        columns={availableColumns}
      />
    </div>
  );
};
