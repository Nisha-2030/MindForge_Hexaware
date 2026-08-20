import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Play,
  ArrowRight,
  Eye,
  Settings2,
  Sparkles
} from 'lucide-react';
import { surveyApi } from '../services/api';
import { useSurvey } from '../context/SurveyContext';
import { AnalysisLoaderModal } from '../components/AnalysisLoaderModal';

export const UploadPage = () => {
  const navigate = useNavigate();
  const { fetchSurveys, switchSurvey } = useSurvey();
  const fileInputRef = useRef(null);

  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadData, setUploadData] = useState(null); // SurveyUploadResponse
  const [selectedFile, setSelectedFile] = useState(null);

  // Mapping state
  const [responseIdCol, setResponseIdCol] = useState('');
  const [ageCol, setAgeCol] = useState('');
  const [timeCol, setTimeCol] = useState('');
  const [selectedRatingCols, setSelectedRatingCols] = useState([]);

  // Validation Config state
  const [minAge, setMinAge] = useState(1);
  const [maxAge, setMaxAge] = useState(120);
  const [minRating, setMinRating] = useState(1);
  const [maxRating, setMaxRating] = useState(5);
  const [minTime, setMinTime] = useState(30);

  // Analysis state
  const [analyzing, setAnalyzing] = useState(false);

  const handleFileSelect = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      alert("Please upload a .csv or .xlsx survey file.");
      return;
    }

    setSelectedFile(file);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await surveyApi.uploadFile(formData);
      const data = res.data;
      setUploadData(data);

      // Populate mappings
      if (data.suggested_mappings) {
        setResponseIdCol(data.suggested_mappings.response_id_col || data.columns[0] || '');
        setAgeCol(data.suggested_mappings.age_col || '');
        setTimeCol(data.suggested_mappings.completion_time_col || '');
        setSelectedRatingCols(data.suggested_mappings.rating_cols || []);
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Upload failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleStartAnalysis = async () => {
    if (!uploadData) return;
    setAnalyzing(true);

    try {
      const payload = {
        column_mapping: {
          response_id_col: responseIdCol,
          age_col: ageCol || null,
          completion_time_col: timeCol || null,
          rating_cols: selectedRatingCols,
          numerical_cols: uploadData.suggested_mappings?.numerical_cols || [],
          categorical_cols: uploadData.suggested_mappings?.categorical_cols || [],
          text_cols: uploadData.suggested_mappings?.text_cols || []
        },
        validation_config: {
          min_age: parseFloat(minAge) || 1,
          max_age: parseFloat(maxAge) || 120,
          min_rating: parseFloat(minRating) || 1,
          max_rating: parseFloat(maxRating) || 5,
          min_completion_time_sec: parseFloat(minTime) || 30
        }
      };

      await surveyApi.analyzeSurvey(uploadData.survey_id, payload);
      await fetchSurveys(uploadData.survey_id);
      switchSurvey(uploadData.survey_id);

      setTimeout(() => {
        setAnalyzing(false);
        navigate('/');
      }, 1500);
    } catch (err) {
      console.error("Analysis execution error:", err);
      alert("Analysis error: " + (err.response?.data?.detail || err.message));
      setAnalyzing(false);
    }
  };

  const toggleRatingCol = (col) => {
    if (selectedRatingCols.includes(col)) {
      setSelectedRatingCols(selectedRatingCols.filter((c) => c !== col));
    } else {
      setSelectedRatingCols([...selectedRatingCols, col]);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn pb-16">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900">Upload & Configure Survey</h2>
        <p className="text-xs text-slate-500 mt-1">
          Import your raw survey dataset (CSV or XLSX) to begin multi-stage quality scoring and anomaly detection.
        </p>
      </div>

      {/* Drag & Drop Upload Card */}
      {!uploadData ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer bg-white ${
            dragOver
              ? 'border-brand-500 bg-brand-50/50 shadow-lg ring-8 ring-brand-500/10'
              : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50/60 shadow-soft'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
            accept=".csv, .xlsx, .xls"
            className="hidden"
          />

          <div className="inline-flex items-center justify-center p-5 bg-brand-50 text-brand-600 rounded-3xl mb-4 shadow-sm">
            <UploadCloud className="w-10 h-10" />
          </div>

          <h3 className="text-base font-bold text-slate-900">
            {uploading ? "Parsing Survey Dataset..." : "Drag & Drop your Survey Dataset here"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Supports CSV and Excel files. Automatic schema inference will detect ID, Age, Ratings, and Durations.
          </p>

          <button
            type="button"
            disabled={uploading}
            className="mt-6 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition-colors"
          >
            {uploading ? "Processing..." : "Select File from Computer"}
          </button>
        </div>
      ) : (
        /* Uploaded Dataset Summary & Configuration Workspace */
        <div className="space-y-6">
          {/* File Overview Bar */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm">{uploadData.filename}</h4>
                <p className="text-xs text-slate-500">
                  {(uploadData.file_size_bytes / 1024).toFixed(1)} KB • {uploadData.row_count.toLocaleString()} rows • {uploadData.column_count} columns
                </p>
              </div>
            </div>

            <button
              onClick={() => { setUploadData(null); setSelectedFile(null); }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 underline"
            >
              Upload different file
            </button>
          </div>

          {/* Dataset Preview Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-brand-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Dataset Preview (First 10 Rows)</h4>
              </div>
              <span className="text-xs text-slate-400 font-medium">{uploadData.columns.length} columns detected</span>
            </div>

            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    {uploadData.columns.map((col) => (
                      <th key={col} className="px-4 py-2.5 whitespace-nowrap">
                        <div>{col}</div>
                        <div className="text-[10px] font-normal text-slate-400">
                          {uploadData.detected_types[col]} • {uploadData.missing_counts[col]} null
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-700">
                  {uploadData.preview_rows.map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50/80">
                      {uploadData.columns.map((col) => (
                        <td key={col} className="px-4 py-2 whitespace-nowrap max-w-xs truncate">
                          {row[col] !== null && row[col] !== undefined ? String(row[col]) : <span className="text-slate-300 italic">null</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Field Mapping Configuration */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Settings2 className="w-4 h-4 text-brand-600" />
              <h3 className="text-sm font-bold text-slate-900">Semantic Column Mapping</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Response ID Field
                </label>
                <select
                  value={responseIdCol}
                  onChange={(e) => setResponseIdCol(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none bg-slate-50 font-medium"
                >
                  {uploadData.columns.map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Age Column (Optional)
                </label>
                <select
                  value={ageCol}
                  onChange={(e) => setAgeCol(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none bg-slate-50 font-medium"
                >
                  <option value="">-- None --</option>
                  {uploadData.columns.map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Duration / Completion Time
                </label>
                <select
                  value={timeCol}
                  onChange={(e) => setTimeCol(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none bg-slate-50 font-medium"
                >
                  <option value="">-- None --</option>
                  {uploadData.columns.map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Question / Rating Columns */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                Rating & Likert Question Columns (Used for Straight-Line Detection)
              </label>
              <div className="flex flex-wrap gap-2">
                {uploadData.columns.map((col) => {
                  const isSelected = selectedRatingCols.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleRatingCol(col)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        isSelected
                          ? 'bg-brand-50 border-brand-500 text-brand-700 font-bold ring-1 ring-brand-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {col} {isSelected && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Validation Configuration Bounds */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Sliders className="w-4 h-4 text-brand-600" />
              <h3 className="text-sm font-bold text-slate-900">Validation Rule Thresholds</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <span className="text-xs font-bold text-slate-800">Age Range Bounds</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={minAge}
                    onChange={(e) => setMinAge(e.target.value)}
                    className="w-16 px-2 py-1 text-xs border rounded bg-white text-center"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="number"
                    value={maxAge}
                    onChange={(e) => setMaxAge(e.target.value)}
                    className="w-16 px-2 py-1 text-xs border rounded bg-white text-center"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <span className="text-xs font-bold text-slate-800">Rating Scale Bounds</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={minRating}
                    onChange={(e) => setMinRating(e.target.value)}
                    className="w-16 px-2 py-1 text-xs border rounded bg-white text-center"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="number"
                    value={maxRating}
                    onChange={(e) => setMaxRating(e.target.value)}
                    className="w-16 px-2 py-1 text-xs border rounded bg-white text-center"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <span className="text-xs font-bold text-slate-800">Min Duration Limit</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={minTime}
                    onChange={(e) => setMinTime(e.target.value)}
                    className="w-20 px-2 py-1 text-xs border rounded bg-white text-center"
                  />
                  <span className="text-xs text-slate-500">seconds</span>
                </div>
              </div>
            </div>
          </div>

          {/* Launch Analysis CTA */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={handleStartAnalysis}
              disabled={analyzing}
              className="px-8 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl text-sm font-extrabold shadow-lg shadow-brand-500/25 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{analyzing ? 'Analyzing Survey...' : 'Analyze Survey'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Analysis Loader Modal */}
      <AnalysisLoaderModal isOpen={analyzing} />
    </div>
  );
};
