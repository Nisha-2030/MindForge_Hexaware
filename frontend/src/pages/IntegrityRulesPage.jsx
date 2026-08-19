import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import SeverityBadge from '../components/common/SeverityBadge';
import Modal from '../components/common/Modal';
import {
  Sliders,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Code2,
  AlertCircle
} from 'lucide-react';

export default function IntegrityRulesPage() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  const [formData, setFormData] = useState({
    rule_code: '',
    rule_name: '',
    description: '',
    rule_type: 'Range',
    target_fields: '',
    condition_expression: '',
    severity: 'HIGH',
    is_active: true
  });

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    try {
      setLoading(true);
      const res = await api.getRules();
      setRules(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingRule(null);
    setFormData({
      rule_code: `RUL_${String(rules.length + 1).padStart(3, '0')}`,
      rule_name: '',
      description: '',
      rule_type: 'Cross-Field',
      target_fields: '',
      condition_expression: '',
      severity: 'HIGH',
      is_active: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (rule) => {
    setEditingRule(rule);
    setFormData({
      rule_code: rule.rule_code,
      rule_name: rule.rule_name,
      description: rule.description || '',
      rule_type: rule.rule_type,
      target_fields: rule.target_fields,
      condition_expression: rule.condition_expression,
      severity: rule.severity,
      is_active: rule.is_active
    });
    setIsModalOpen(true);
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    try {
      if (editingRule) {
        await api.updateRule(editingRule.id, formData);
      } else {
        await api.createRule(formData);
      }
      setIsModalOpen(false);
      loadRules();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to save rule.');
    }
  };

  const handleDeleteRule = async (id) => {
    if (!confirm('Are you sure you want to delete this integrity rule?')) return;
    try {
      await api.deleteRule(id);
      loadRules();
    } catch (err) {
      alert('Failed to delete rule.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Deterministic Rule Engine</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Configurable Survey Integrity Rules</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure referential, existential, domain, range, and cross-field logic evaluated during ingestion.
          </p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center space-x-2 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Define New Rule</span>
        </button>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map((r) => (
          <div key={r.id} className="mospi-card p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900 font-mono bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {r.rule_code}
                </span>
                <SeverityBadge severity={r.severity} />
              </div>
              <h3 className="text-sm font-bold text-slate-800 mt-2">{r.rule_name}</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{r.description}</p>
            </div>

            <div className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] overflow-x-auto">
              <span className="text-emerald-400 font-bold">IF: </span>
              <span>{r.condition_expression}</span>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-400">Type: <strong className="text-slate-600">{r.rule_type}</strong></span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleOpenEditModal(r)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
                  title="Edit Rule"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteRule(r.id)}
                  className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                  title="Delete Rule"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Rule Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRule ? `Edit Rule: ${editingRule.rule_code}` : 'Create Integrity Rule'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveRule} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Rule Code</label>
              <input
                type="text"
                required
                value={formData.rule_code}
                onChange={(e) => setFormData({ ...formData, rule_code: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Rule Type</label>
              <select
                value={formData.rule_type}
                onChange={(e) => setFormData({ ...formData, rule_type: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="Range">Range Validation</option>
                <option value="Domain">Domain Integrity</option>
                <option value="Cross-Field">Cross-Field Logic</option>
                <option value="Referential">Referential Hierarchy</option>
                <option value="Temporal">Temporal / Velocity</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Rule Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Valid Human Age Range"
              value={formData.rule_name}
              onChange={(e) => setFormData({ ...formData, rule_name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Detailed explanation of the validation rationale..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Target Fields (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. age, occupation_nco"
              value={formData.target_fields}
              onChange={(e) => setFormData({ ...formData, target_fields: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Python Condition Expression (Flags when True)</label>
            <input
              type="text"
              required
              placeholder="e.g. age < 0 or age > 115"
              value={formData.condition_expression}
              onChange={(e) => setFormData({ ...formData, condition_expression: e.target.value })}
              className="w-full bg-slate-900 text-emerald-400 font-mono border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Severity</label>
              <select
                value={formData.severity}
                onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center space-x-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded text-blue-600 w-4 h-4"
                />
                <span className="font-semibold">Rule Active</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm transition-colors"
            >
              Save Integrity Rule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
