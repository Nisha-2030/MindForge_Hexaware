import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import {
  FileText,
  Download,
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
  Calendar,
  Sparkles
} from 'lucide-react';

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [reportType, setReportType] = useState('Validation Report');
  const [fileFormat, setFileFormat] = useState('PDF');
  const [title, setTitle] = useState('PLFS Round-82 Master Validation & Anomaly Audit');
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const res = await api.getReports();
      setReports(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    setDownloadNotice(null);
    try {
      const res = await api.generateReport({
        title,
        report_type: reportType,
        file_format: fileFormat
      });
      setDownloadNotice(`Report ${res.report_id} generated successfully (${fileFormat}).`);
      loadReports();
    } catch (err) {
      alert('Failed to generate report.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Dissemination & Audit</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Official Survey Audit Reports & Exports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Export comprehensive anomaly dossiers, quality scorecards, and enumerator diagnostics in PDF/HTML, CSV, and JSON formats.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Generator Form */}
        <div className="lg:col-span-5 mospi-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">
            Generate Audit Dossier
          </h3>

          <form onSubmit={handleGenerateReport} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Report Classification</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="Validation Report">Comprehensive Validation Summary</option>
                <option value="Record Anomaly Report">Record Anomaly Dossier</option>
                <option value="Enumerator Report">Enumerator Diagnostic & Bias Report</option>
                <option value="Cluster Report">Cluster Demographic Shift Report</option>
                <option value="Aggregate Report">Macro Aggregate Indicators Report</option>
                <option value="Executive Summary">HSD Executive Briefing Note</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Dossier Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Target Export Format</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'PDF', label: 'Printable HTML/PDF', icon: FileText },
                  { id: 'CSV', label: 'CSV Spreadsheet', icon: FileSpreadsheet },
                  { id: 'JSON', label: 'Structured JSON', icon: FileCode }
                ].map((fmt) => {
                  const Icon = fmt.icon;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setFileFormat(fmt.id)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-center text-center transition-all ${
                        fileFormat === fmt.id
                          ? 'bg-blue-50 border-blue-600 text-blue-700 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span className="text-[10px]">{fmt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {downloadNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{downloadNotice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isGenerating ? 'Compiling Dossier...' : 'Generate & Export Report'}</span>
            </button>
          </form>
        </div>

        {/* Generated Reports List */}
        <div className="lg:col-span-7 mospi-card p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">
            Historical Generated Reports ({reports.length})
          </h3>

          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-1">
            {reports.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No reports compiled yet. Use the form on the left to export your first report.
              </div>
            ) : reports.map((rep) => (
              <div key={rep.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-900">{rep.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {rep.report_type} • Format: <span className="font-semibold text-slate-700">{rep.file_format}</span> • {new Date(rep.created_at).toLocaleString()}
                  </div>
                </div>
                <a
                  href={`/static/reports/${rep.report_id}.${rep.file_format.toLowerCase() === 'csv' ? 'csv' : rep.file_format.toLowerCase() === 'json' ? 'json' : 'html'}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-blue-700 text-xs font-bold rounded-lg transition-colors flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
