import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import MetricCard from '../components/common/MetricCard';
import SeverityBadge from '../components/common/SeverityBadge';
import {
  FileCheck2,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Users,
  MapPin,
  ArrowUpRight
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { Link } from 'react-router-dom';

export default function OverviewDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Loading MoSPI Survey Analytics...</p>
        </div>
      </div>
    );
  }

  const severityData = [
    { name: 'Critical', value: data.severity_distribution?.CRITICAL || 0, color: '#dc2626' },
    { name: 'High', value: data.severity_distribution?.HIGH || 0, color: '#f43f5e' },
    { name: 'Medium', value: data.severity_distribution?.MEDIUM || 0, color: '#f59e0b' },
    { name: 'Low / Normal', value: data.severity_distribution?.LOW || 0, color: '#10b981' }
  ];

  const levelData = [
    { name: 'Integrity Rules', count: data.level_distribution?.['Rule Validation'] || 0, fill: '#0f3a68' },
    { name: 'Historical Norms', count: data.level_distribution?.['Historical Deviation'] || 0, fill: '#2563eb' },
    { name: 'Isolation Forest', count: data.level_distribution?.['ML Isolation Forest'] || 0, fill: '#8b5cf6' },
    { name: 'Cluster / Temporal', count: data.level_distribution?.['Hierarchical / Temporal'] || 0, fill: '#059669' }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Executive Overview</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Periodic Labour Force Survey (PLFS) 2026</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Round-82 • Standalone 2nd Validation Layer • National Statistical Office (NSO)
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/validate"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center space-x-2 transition-colors"
          >
            <span>Run Validation</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          title="Total Evaluated"
          value={data.total_records.toLocaleString()}
          subtitle="Household Records"
          icon={FileCheck2}
          color="navy"
        />
        <MetricCard
          title="Potential Inconsistencies"
          value={data.flagged_records.toLocaleString()}
          subtitle={`${((data.flagged_records / data.total_records) * 100).toFixed(1)}% Flag Rate`}
          icon={AlertTriangle}
          color="amber"
        />
        <MetricCard
          title="High / Critical Risk"
          value={data.high_risk_records.toLocaleString()}
          subtitle="Mandatory Field Review"
          icon={Flame}
          color="red"
        />
        <MetricCard
          title="Validated Normal"
          value={data.normal_records.toLocaleString()}
          subtitle="Meets Statistical Bounds"
          icon={CheckCircle2}
          color="green"
        />
        <MetricCard
          title="Data Quality Index"
          value={`${data.data_quality_score}%`}
          subtitle="Composite Trust Score"
          icon={ShieldCheck}
          color="blue"
        />
      </div>

      {/* Charts Row 1: Severity Donut & Level Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Severity Donut */}
        <div className="lg:col-span-5 mospi-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Anomaly Severity Breakdown</h3>
              <p className="text-xs text-slate-500">Multi-signal probabilistic risk categorization</p>
            </div>
          </div>
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name) => [`${val} records`, name]}
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Level Breakdown Bar Chart */}
        <div className="lg:col-span-7 mospi-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Anomalies Detected by Intelligence Layer</h3>
              <p className="text-xs text-slate-500">Rules vs Historical Baselines vs Isolation Forest ML</p>
            </div>
          </div>
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {levelData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Temporal Monthly Trend & State Geographic Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Trend */}
        <div className="lg:col-span-7 mospi-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Temporal Employment Trend (WPR) vs Expected</h3>
              <p className="text-xs text-slate-500">Highlighting Month 6 statistical drift spike</p>
            </div>
          </div>
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly_trend} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[40, 90]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="observed_wpr" stroke="#2563eb" strokeWidth={2.5} name="Observed WPR %" dot={{ r: 4 }} />
                <Line type="monotone" dataKey="expected_wpr" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={2} name="Historical Expected WPR %" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* State Anomaly Summary Table */}
        <div className="lg:col-span-5 mospi-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Anomalies by Major State</h3>
              <p className="text-xs text-slate-500">Geographic distribution of flagged records</p>
            </div>
          </div>
          <div className="mt-3 space-y-3 max-h-60 overflow-y-auto pr-1">
            {data.state_anomalies?.map((s, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded bg-blue-100 text-blue-800 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-slate-800">{s.state}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-rose-600">{s.count} flags</span>
                  <span className="text-[10px] text-slate-400">({((s.count / data.flagged_records) * 100).toFixed(0)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Top Risky Enumerators & Clusters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Risky Enumerators */}
        <div className="mospi-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-800">Priority Enumerator Scrutiny List</h3>
            </div>
            <Link to="/enumerators" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center">
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.top_risky_enumerators?.map((e, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900">{e.enumerator_id}</span>
                    <span className="text-[11px] text-slate-500">• {e.district}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Employment Rate: <span className="font-semibold text-slate-800">{e.employment_rate}%</span> (Peer Z-Score: <span className="font-semibold text-rose-600">{e.peer_deviation_score}</span>)
                  </div>
                </div>
                <SeverityBadge severity={e.risk_level} />
              </div>
            ))}
          </div>
        </div>

        {/* Top Risky Clusters */}
        <div className="mospi-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-800">Priority Cluster Demographic Shifts</h3>
            </div>
            <Link to="/clusters" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center">
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {data.top_risky_clusters?.map((c, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900">{c.cluster_id}</span>
                    <span className="text-[11px] text-slate-500">• {c.district}, {c.state}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Demographic Shift Score: <span className="font-semibold text-rose-600">{c.anomaly_score} / 100</span>
                  </div>
                </div>
                <SeverityBadge severity={c.risk_level} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
