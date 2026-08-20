import React, { useState } from 'react';
import { X, Plus, ShieldCheck } from 'lucide-react';
import { surveyApi } from '../services/api';

export const CreateRuleModal = ({ isOpen, onClose, onRuleCreated, columns = [] }) => {
  const [name, setName] = useState('');
  const [column, setColumn] = useState(columns[0] || '');
  const [ruleType, setRuleType] = useState('Range');
  const [severity, setSeverity] = useState('Error');
  const [condition, setCondition] = useState('');
  const [minVal, setMinVal] = useState('');
  const [maxVal, setMaxVal] = useState('');
  const [allowedVals, setAllowedVals] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let params = {};
      let condStr = condition;

      if (ruleType === 'Range') {
        params = { min: parseFloat(minVal) || 0, max: parseFloat(maxVal) || 100 };
        condStr = `${minVal} - ${maxVal}`;
      } else if (ruleType === 'Allowed Set') {
        const arr = allowedVals.split(',').map((s) => s.trim()).filter(Boolean);
        params = { allowed: arr };
        condStr = `Must be in [${arr.join(', ')}]`;
      } else if (ruleType === 'Required') {
        condStr = 'Field cannot be empty';
      }

      await surveyApi.createRule({
        name,
        column,
        rule_type: ruleType,
        condition: condStr,
        severity,
        status: true,
        params
      });

      if (onRuleCreated) onRuleCreated();
      onClose();
    } catch (err) {
      console.error("Error creating rule:", err);
      alert("Failed to create rule: " + (err.response?.data?.detail || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Create Data Quality Rule</h3>
            <p className="text-xs text-slate-500">Configure deterministic validation rule constraints</p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Rule Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Valid Customer Age Bounds"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Target Column
              </label>
              <select
                value={column}
                onChange={(e) => setColumn(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none bg-white"
                required
              >
                {columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Rule Type
              </label>
              <select
                value={ruleType}
                onChange={(e) => setRuleType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none bg-white"
              >
                <option value="Range">Range (Min - Max)</option>
                <option value="Required">Required (Non-Empty)</option>
                <option value="Data Type">Data Type (Numeric)</option>
                <option value="Allowed Set">Allowed Set (Categorical)</option>
                <option value="Format">Format (Regex)</option>
                <option value="Custom">Custom Constraint</option>
              </select>
            </div>
          </div>

          {ruleType === 'Range' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Minimum Value
                </label>
                <input
                  type="number"
                  step="any"
                  value={minVal}
                  onChange={(e) => setMinVal(e.target.value)}
                  placeholder="e.g. 1"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Maximum Value
                </label>
                <input
                  type="number"
                  step="any"
                  value={maxVal}
                  onChange={(e) => setMaxVal(e.target.value)}
                  placeholder="e.g. 120"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                  required
                />
              </div>
            </div>
          )}

          {ruleType === 'Allowed Set' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Allowed Values (Comma Separated)
              </label>
              <input
                type="text"
                value={allowedVals}
                onChange={(e) => setAllowedVals(e.target.value)}
                placeholder="e.g. Full-time, Part-time, Student, Retired"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Violation Severity
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="severity"
                  checked={severity === 'Error'}
                  onChange={() => setSeverity('Error')}
                  className="text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <span className="text-xs font-bold text-rose-700">Error</span>
                  <p className="text-[11px] text-slate-500">Critical schema failure</p>
                </div>
              </label>

              <label className="flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="severity"
                  checked={severity === 'Warning'}
                  onChange={() => setSeverity('Warning')}
                  className="text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <span className="text-xs font-bold text-amber-700">Warning</span>
                  <p className="text-[11px] text-slate-500">Risk penalty flag</p>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Creating...' : 'Create Rule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
