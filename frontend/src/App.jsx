import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';

import OverviewDashboard from './pages/OverviewDashboard';
import DataUploadPage from './pages/DataUploadPage';
import ValidationRunnerPage from './pages/ValidationRunnerPage';
import RecordAnomaliesPage from './pages/RecordAnomaliesPage';
import EnumeratorAnalysisPage from './pages/EnumeratorAnalysisPage';
import ClusterAnalysisPage from './pages/ClusterAnalysisPage';
import AggregateAnalysisPage from './pages/AggregateAnalysisPage';
import TemporalAnalysisPage from './pages/TemporalAnalysisPage';
import IntegrityRulesPage from './pages/IntegrityRulesPage';
import AIInsightsPage from './pages/AIInsightsPage';
import HumanReviewPage from './pages/HumanReviewPage';
import ReportsPage from './pages/ReportsPage';
import AuditLogsPage from './pages/AuditLogsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [currentRole, setCurrentRole] = useState('Data Supervisor');

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
        <Header currentRole={currentRole} onRoleChange={setCurrentRole} />
        <div className="flex flex-1">
          <Sidebar />
          <main className="flex-1 p-6 max-w-7xl mx-auto w-full overflow-x-hidden">
            <Routes>
              <Route path="/" element={<OverviewDashboard />} />
              <Route path="/upload" element={<DataUploadPage />} />
              <Route path="/validate" element={<ValidationRunnerPage />} />
              <Route path="/anomalies" element={<RecordAnomaliesPage />} />
              <Route path="/enumerators" element={<EnumeratorAnalysisPage />} />
              <Route path="/clusters" element={<ClusterAnalysisPage />} />
              <Route path="/aggregates" element={<AggregateAnalysisPage />} />
              <Route path="/temporal" element={<TemporalAnalysisPage />} />
              <Route path="/rules" element={<IntegrityRulesPage />} />
              <Route path="/insights" element={<AIInsightsPage />} />
              <Route path="/reviews" element={<HumanReviewPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/audit-logs" element={<AuditLogsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
