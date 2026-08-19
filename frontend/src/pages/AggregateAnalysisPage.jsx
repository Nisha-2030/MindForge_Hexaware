import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Layers, TrendingUp, AlertCircle, ArrowUpDown } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function AggregateAnalysisPage() {
  const [aggregates, setAggregates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAggregates();
  }, []);

  const loadAggregates = async () => {
    try {
      setLoading(true);
      const res = await api.getAggregates();
      setAggregates(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const chartData = aggregates.map(a => ({
    name: a.entity_name,
    Observed: a.observed_value,
    Expected: a.expected_value,
    Deviation: a.deviation
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Macro Indicator Scrutiny</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Aggregate-Level Indicators vs Historical Norms</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare State & District labour force indicators (WPR, LFPR, Earnings) against official historical expectations.
          </p>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="mospi-card p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-800">State Worker Population Ratio (WPR %): Observed vs Historical</h3>
            <p className="text-xs text-slate-500">Highlighting significant regional deviations</p>
          </div>
        </div>

        <div className="h-72 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis domain={[30, 80]} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }} />
              <Legend verticalAlign="bottom" height={36} iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="Observed" fill="#2563eb" radius={[4, 4, 0, 0]} name="Observed 2026 (%)" />
              <Bar dataKey="Expected" fill="#94a3b8" radius={[4, 4, 0, 0]} name="Expected Historical Norm (%)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Data Table */}
      <div className="mospi-card overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            State-Level Aggregate Indicator Summary
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px]">
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4">Indicator</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Observed Value</th>
                <th className="py-3 px-4">Expected Value</th>
                <th className="py-3 px-4">Deviation</th>
                <th className="py-3 px-4">Z-Score</th>
                <th className="py-3 px-4">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {aggregates.map((a, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-bold text-slate-900">{a.entity_name}</td>
                  <td className="py-3 px-4 text-slate-600">{a.indicator}</td>
                  <td className="py-3 px-4 text-slate-500">{a.period}</td>
                  <td className="py-3 px-4 font-bold text-blue-900">{a.observed_value}%</td>
                  <td className="py-3 px-4 text-slate-600">{a.expected_value}%</td>
                  <td className="py-3 px-4 font-bold text-rose-600">
                    {a.deviation > 0 ? `+${a.deviation}` : a.deviation}%
                  </td>
                  <td className="py-3 px-4 text-slate-700">z={a.z_score}</td>
                  <td className="py-3 px-4">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      a.risk_level === 'CRITICAL' ? 'bg-red-100 text-red-800' : a.risk_level === 'ELEVATED' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {a.risk_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
