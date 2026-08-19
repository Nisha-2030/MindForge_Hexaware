import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import SeverityBadge from '../components/common/SeverityBadge';
import {
  MapPin,
  Search,
  Building,
  AlertTriangle,
  Layers,
  ShieldAlert,
  Compass
} from 'lucide-react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

export default function ClusterAnalysisPage() {
  const [clusters, setClusters] = useState([]);
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadClusters();
  }, []);

  const loadClusters = async () => {
    try {
      setLoading(true);
      const res = await api.getClusters();
      setClusters(res);
      if (res.length > 0) {
        setSelectedCluster(res[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = clusters.filter(c =>
    c.cluster_id.toLowerCase().includes(search.toLowerCase()) ||
    (c.district && c.district.toLowerCase().includes(search.toLowerCase())) ||
    (c.state && c.state.toLowerCase().includes(search.toLowerCase()))
  );

  // Geographic scatter data (privacy-safe aggregated district centroids)
  const mapScatterData = clusters.map(c => ({
    name: c.cluster_id,
    state: c.state,
    district: c.district,
    x: c.longitude || 78.0,
    y: c.latitude || 20.0,
    z: c.cluster_anomaly_score,
    risk: c.risk_level
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Spatial & FSU Analytics</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Cluster / First Stage Unit (FSU) Analysis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Detect demographic anomalies, stratum contradictions, and distribution shifts across primary sampling units.
          </p>
        </div>
        <div className="text-xs text-slate-500 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
          <span>Privacy Preserved:</span> <span className="font-semibold text-slate-800">Aggregated District Level Only</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Clusters Table */}
        <div className="lg:col-span-7 mospi-card p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search Cluster ID, District..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Cluster / FSU</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Stratum</th>
                  <th className="py-2.5 px-3">Emp. Rate</th>
                  <th className="py-2.5 px-3">Shift Score</th>
                  <th className="py-2.5 px-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filtered.map((c) => {
                  const isSelected = selectedCluster?.cluster_id === c.cluster_id;
                  return (
                    <tr
                      key={c.cluster_id}
                      onClick={() => setSelectedCluster(c)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/80 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-900">{c.cluster_id}</td>
                      <td className="py-2.5 px-3 text-slate-600">{c.district}, {c.state}</td>
                      <td className="py-2.5 px-3">{c.stratum}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{c.anomaly_rate}%</td>
                      <td className="py-2.5 px-3 font-bold text-rose-600">{c.cluster_anomaly_score}</td>
                      <td className="py-2.5 px-3">
                        <SeverityBadge severity={c.risk_level} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Geographic Distribution Scatter & Profile */}
        <div className="lg:col-span-5 space-y-6">
          {/* Spatial Scatter Bubble Map */}
          <div className="mospi-card p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Compass className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Regional Cluster Anomaly Map
                </h4>
              </div>
              <span className="text-[10px] text-slate-400">Lat/Lng Aggregates</span>
            </div>

            <div className="h-56 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" dataKey="x" name="Longitude" domain={[68, 92]} tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <YAxis type="number" dataKey="y" name="Latitude" domain={[8, 32]} tick={{ fontSize: 9, fill: '#94a3b8' }} />
                  <ZAxis type="number" dataKey="z" range={[40, 200]} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    formatter={(val, name, item) => [
                      `${item.payload.name} (${item.payload.district}) - Anomaly Score: ${item.payload.z}`,
                      'Cluster'
                    ]}
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Scatter data={mapScatterData}>
                    {mapScatterData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.risk === 'CRITICAL' ? '#dc2626' : entry.risk === 'HIGH' ? '#f43f5e' : '#2563eb'}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Selected Cluster Profile */}
          {selectedCluster && (
            <div className="mospi-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="text-xs font-bold text-slate-900">{selectedCluster.cluster_id} Detailed Metrics</h4>
                <SeverityBadge severity={selectedCluster.risk_level} />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] text-slate-400">Total Households</div>
                  <div className="font-bold text-slate-800 text-sm">{selectedCluster.total_households}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] text-slate-400">Shift Score</div>
                  <div className="font-bold text-rose-600 text-sm">{selectedCluster.distribution_shift_score} / 100</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                Identified demographic composition shift in employment profile compared to neighboring sampling units in {selectedCluster.district}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
