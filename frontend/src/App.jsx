import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SurveyProvider } from './context/SurveyContext';
import { DashboardLayout } from './layouts/DashboardLayout';

import { OverviewPage } from './pages/OverviewPage';
import { UploadPage } from './pages/UploadPage';
import { ResponseAnalysisPage } from './pages/ResponseAnalysisPage';
import { FlaggedResponsesPage } from './pages/FlaggedResponsesPage';
import { ResponseDetailsPage } from './pages/ResponseDetailsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AiInsightsPage } from './pages/AiInsightsPage';
import { RulesPage } from './pages/RulesPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <SurveyProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="upload" element={<UploadPage />} />
            <Route path="responses" element={<ResponseAnalysisPage />} />
            <Route path="flagged" element={<FlaggedResponsesPage />} />
            <Route path="details" element={<ResponseDetailsPage />} />
            <Route path="details/:responseId" element={<ResponseDetailsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="insights" element={<AiInsightsPage />} />
            <Route path="rules" element={<RulesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SurveyProvider>
  );
}

export default App;
