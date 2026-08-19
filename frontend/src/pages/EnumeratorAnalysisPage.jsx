import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import SeverityBadge from '../components/common/SeverityBadge';
import {
  Users,
  Search,
  Eye,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle2,
  BarChart3
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

export default function EnumeratorAnalysisPage() {
  const [enumerators, setEnumerators] = useState([]);
  const [selectedEnum, setSelectedEnum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadEnumerators();
  }, []);

  const loadEnumerators = async () => {
    try {
      setLoading(true);
      const res = await api.getEnumerators();
      setEnumerators(res);
      if (res.length > 0) {
        setSelectedEnum(res[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = enumerators.filter(e =>
    e.enumerator_id.toLowerCase().includes(search.toLowerCase()) ||
    (e.district && e.district.toLowerCase().includes(search.toLowerCase())) ||
    (e.state && e.state.toLowerCase().includes(search.toLowerCase()))
  );

  const comparisonChartData = selectedEnum ? [
    { metric: 'Employment Rate (%)', Enumerator: selectedEnum.anomaly_rate, PeerAverage: 53.4 },
    { metric: 'Interview Speed (Mins)', Enumerator: selectedEnum.avg_completion_time, PeerAverage: 25.0 },
    { metric: 'Missing Field Rate (%)', Enumerator: selectedEnum.missing_rate, PeerAverage: 1.2 }
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Field Diagnostics</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Enumerator Behaviour & Peer Deviation Analysis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical peer benchmarking across districts to uncover potential interviewer bias and atypical response distributions.
          </p>
        </div>
        <div className="text-xs text-slate-500 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
          <span className="font-semibold text-slate-800">40 Active Enumerators</span> Monitored
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Enumerators Table */}
        <div className="lg:col-span-7 mospi-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search Enumerator ID, District..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Enumerator</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Records</th>
                  <th className="py-2.5 px-3">Emp. Rate</th>
                  <th className="py-2.5 px-3">Peer Z-Score</th>
                  <th className="py-2.5 px-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filtered.map((e) => {
                  const isSelected = selectedEnum?.enumerator_id === e.enumerator_id;
                  return (
                    <tr
                      key={e.enumerator_id}
                      onClick={() => setSelectedEnum(e)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/80 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-900">{e.enumerator_id}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {e.district || 'District'}
                      </td>
                      <td className="py-2.5 px-3">{e.total_records}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{e.anomaly_rate}%</td>
                      <td className="py-2.5 px-3 font-bold text-rose-600">
                        {e.peer_deviation_score > 0 ? `+${e.peer_deviation_score}` : e.peer_deviation_score}
                      </td>
                      <td className="py-2.5 px-3">
                        <SeverityBadge severity={e.risk_level} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Selected Enumerator Drill-Down & Peer Radar/Bar */}
        <div className="lg:col-span-5 mospi-card p-6 space-y-5">
          {selectedEnum ? (
            <>
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedEnum.enumerator_id} Profile</h3>
                  <p className="text-xs text-slate-500">{selectedEnum.district}, {selectedEnum.state}</p>
                </div>
                <SeverityBadge severity={selectedEnum.risk_level} />
              </div>

              {/* Status banner */}
              <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                selectedEnum.risk_level in ['CRITICAL', 'HIGH']
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}>
                <div className="font-bold flex items-center space-x-1.5 mb-0.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Audit Classification: {selectedEnum.status}</span>
                </div>
                <span>
                  {selectedEnum.risk_level in ['CRITICAL', 'HIGH']
                    ? `Shows significant peer deviation (+${selectedEnum.peer_deviation_score} std devs). Supervisor recommended to conduct on-site spot-check verification.`
                    : 'Enumerator performance metrics align within expected peer variances.'}
                </span>
              </div>

              {/* Benchmark Comparison Chart */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Enumerator vs Regional Peer Benchmark
                </h4>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonChartData} margin={{ top: 15, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }} />
                      <Legend verticalAlign="bottom" height={30} iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="Enumerator" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="PeerAverage" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Specific stats */}
              <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] text-slate-400">Total Interviews</div>
                  <div className="font-bold text-slate-800 text-sm mt-0.5">{selectedEnum.total_records}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] text-slate-400">Avg Duration</div>
                  <div className="font-bold text-slate-800 text-sm mt-0.5">{selectedEnum.avg_completion_time} Mins</div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-slate-400 text-xs">
              Select an enumerator to inspect peer deviation profile.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
