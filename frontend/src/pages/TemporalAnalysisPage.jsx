import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { TrendingUp, AlertTriangle, Calendar, Info } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea
} from 'recharts';

export default function TemporalAnalysisPage() {
  const [temporalData, setTemporalData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTemporal();
  }, []);

  const loadTemporal = async () => {
    try {
      setLoading(true);
      const res = await api.getTemporal();
      setTemporalData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Time-Series Intelligence</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Temporal Drift & Seasonality Analysis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Rolling metrics, Exponentially Weighted Moving Average (EWMA), and sudden trajectory shift detection.
          </p>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="mospi-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Worker Population Ratio (WPR %): Month-on-Month Trajectory
            </h3>
            <p className="text-xs text-slate-500">
              Control Band: 48.0% - 58.0% (Upper & Lower 3-Sigma Tolerance)
            </p>
          </div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
            <AlertTriangle className="w-4 h-4" />
            <span>Temporal Spike Detected in Month 06</span>
          </div>
        </div>

        <div className="h-80 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={temporalData?.data_points || []} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis domain={[40, 85]} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }} />
              <Legend verticalAlign="bottom" height={36} iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              <Line type="monotone" dataKey="observed" stroke="#2563eb" strokeWidth={3} name="Observed Rate (%)" dot={{ r: 5 }} />
              <Line type="monotone" dataKey="expected" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={2} name="Historical Baseline (53.5%)" dot={false} />
              <Line type="monotone" dataKey="ewma" stroke="#8b5cf6" strokeWidth={2} name="EWMA Trend (%)" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Data Table */}
      <div className="mospi-card overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Monthly Chronological Scrutiny Log (2026)
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px]">
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Observed WPR</th>
                <th className="py-3 px-4">Historical Baseline</th>
                <th className="py-3 px-4">EWMA Filtered</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Audit Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {temporalData?.data_points?.map((dp, idx) => (
                <tr key={idx} className={dp.is_anomaly ? 'bg-rose-50/50' : 'hover:bg-slate-50'}>
                  <td className="py-3 px-4 font-bold text-slate-900">{dp.period}</td>
                  <td className="py-3 px-4 font-bold text-blue-900">{dp.observed}%</td>
                  <td className="py-3 px-4 text-slate-600">{dp.expected}%</td>
                  <td className="py-3 px-4 text-purple-700">{dp.ewma}%</td>
                  <td className="py-3 px-4">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      dp.is_anomaly ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {dp.is_anomaly ? 'TEMPORAL DRIFT' : 'NORMAL'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {dp.note || 'Within standard seasonal variance bounds'}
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
