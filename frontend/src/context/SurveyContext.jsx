import React, { createContext, useContext, useState, useEffect } from 'react';
import { surveyApi } from '../services/api';

const SurveyContext = createContext();

export const SurveyProvider = ({ children }) => {
  const [surveys, setSurveys] = useState([]);
  const [activeSurveyId, setActiveSurveyId] = useState(null);
  const [activeSurvey, setActiveSurvey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);

  const fetchSurveys = async (selectId = null) => {
    setLoading(true);
    try {
      const res = await surveyApi.listSurveys();
      const list = res.data || [];
      setSurveys(list);
      setBackendConnected(true);

      let targetId = selectId || activeSurveyId;
      if (!targetId && list.length > 0) {
        targetId = list[0].survey_id;
      }

      if (targetId) {
        setActiveSurveyId(targetId);
        const match = list.find((s) => s.survey_id === targetId);
        if (match) {
          setActiveSurvey(match);
        }
      }
    } catch (err) {
      console.warn("Could not reach backend survey list:", err);
      setBackendConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSurveys();
  }, []);

  useEffect(() => {
    if (activeSurveyId && surveys.length > 0) {
      const match = surveys.find((s) => s.survey_id === activeSurveyId);
      if (match) {
        setActiveSurvey(match);
      }
    }
  }, [activeSurveyId, surveys]);

  const loadDemo = async () => {
    setIsDemoLoading(true);
    try {
      const res = await surveyApi.loadDemo();
      const demoId = res.data?.survey_id || 'demo_student_satisfaction';
      await fetchSurveys(demoId);
      return res.data;
    } catch (err) {
      console.error("Error loading demo dataset:", err);
      throw err;
    } finally {
      setIsDemoLoading(false);
    }
  };

  const switchSurvey = (id) => {
    setActiveSurveyId(id);
    const match = surveys.find((s) => s.survey_id === id);
    if (match) {
      setActiveSurvey(match);
    }
  };

  return (
    <SurveyContext.Provider
      value={{
        surveys,
        activeSurveyId,
        activeSurvey,
        loading,
        isDemoLoading,
        backendConnected,
        fetchSurveys,
        switchSurvey,
        loadDemo,
      }}
    >
      {children}
    </SurveyContext.Provider>
  );
};

export const useSurvey = () => {
  const context = useContext(SurveyContext);
  if (!context) {
    throw new Error('useSurvey must be used within a SurveyProvider');
  }
  return context;
};
