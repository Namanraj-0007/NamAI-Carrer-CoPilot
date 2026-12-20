import { useReducer, useEffect, useState } from 'react';
import api from '../services/api';
import { AnalysisContext } from './AnalysisContextCore';

const STORAGE_KEY = 'namai_career_copilot_state_v2';

const DEFAULT_APPLICATIONS = [];

function createResumeBuilder(user) {
  return {
    template: 'modern',
    personalInfo: { fullName: user?.fullName || '', title: '', email: user?.email || '', phone: '', location: '', website: '', linkedin: '', github: '' },
    summary: '', skills: [], experience: [], education: [], projects: [], certifications: [],
  };
}

function loadStoredState(storageKey) {
  try {
    const raw = storageKey ? localStorage.getItem(storageKey) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...parsed,
        loading: false,
        error: null
      };
    }
  } catch (e) {
    console.warn('Could not parse stored state:', e);
  }
  return null;
}

function createInitialState(user, storageKey) {
  return loadStoredState(storageKey) || {
    analysis: null,
    loading: false,
    error: null,
    jobMatches: [],
    activeTab: 'overview',
    savedJobMatches: [],
    coverLetters: [],
    interviewHistory: [],
    copilotMessages: [],
    applications: DEFAULT_APPLICATIONS,
    roadmapProgress: {},
    resumeBuilderData: createResumeBuilder(user),
    savedResumes: [],
    userProfile: {
      fullName: user?.fullName || 'Candidate',
      title: '',
      email: user?.email || '',
      targetRole: '',
      experienceLevel: 'Entry'
    }
  };
}

function reducer(state, action) {
  switch (action.type) {
    case 'LOAD_PERSISTED_STATE':
      return { ...state, ...action.payload, loading: false, error: null };

    case 'LOADING':
      return { ...state, loading: true, error: null };
    
    case 'ANALYSIS_SUCCESS': {
      const analysis = action.payload;
      const updatedBuilder = {
        ...state.resumeBuilderData,
        personalInfo: {
          ...state.resumeBuilderData.personalInfo,
          fullName: analysis.candidate_name || state.resumeBuilderData.personalInfo.fullName,
          email: analysis.email || state.resumeBuilderData.personalInfo.email,
          phone: analysis.phone || state.resumeBuilderData.personalInfo.phone,
        },
        skills: (analysis.skills && analysis.skills.length > 0)
          ? analysis.skills.map(s => String(s).trim())
          : state.resumeBuilderData.skills,
        summary: analysis.executive_summary || analysis.suggestions || state.resumeBuilderData.summary
      };

      return { 
        ...state, 
        loading: false, 
        analysis,
        roadmapProgress: JSON.stringify(analysis.roadmap) === JSON.stringify(state.analysis?.roadmap) ? state.roadmapProgress : {},
        jobMatches: analysis.jobMatches || state.jobMatches,
        resumeBuilderData: updatedBuilder,
        userProfile: {
          ...state.userProfile,
          fullName: analysis.candidate_name || state.userProfile.fullName,
          email: analysis.email || state.userProfile.email,
          targetRole: analysis.domain || state.userProfile.targetRole,
          experienceLevel: analysis.experience_level || state.userProfile.experienceLevel
        },
        error: null 
      };
    }

    case 'JOB_MATCHES_SUCCESS':
      return { ...state, jobMatches: action.payload || [], loading: false };

    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload };

    case 'SAVE_JOB_MATCH':
      return {
        ...state,
        savedJobMatches: [action.payload, ...state.savedJobMatches.filter(m => m.id !== action.payload.id)]
      };

    case 'DELETE_JOB_MATCH':
      return {
        ...state,
        savedJobMatches: state.savedJobMatches.filter(m => m.id !== action.payload)
      };

    case 'SAVE_COVER_LETTER':
      return {
        ...state,
        coverLetters: [action.payload, ...state.coverLetters.filter(c => c.id !== action.payload.id)]
      };

    case 'DELETE_COVER_LETTER':
      return {
        ...state,
        coverLetters: state.coverLetters.filter(c => c.id !== action.payload)
      };

    case 'ADD_INTERVIEW_SESSION':
      return {
        ...state,
        interviewHistory: [action.payload, ...state.interviewHistory]
      };

    case 'SET_APPLICATIONS':
      return { ...state, applications: action.payload };

    case 'ADD_APPLICATION':
      return {
        ...state,
        applications: [action.payload, ...state.applications]
      };

    case 'UPDATE_APPLICATION':
      return {
        ...state,
        applications: state.applications.map(app => 
          app.id === action.payload.id ? { ...app, ...action.payload } : app
        )
      };

    case 'DELETE_APPLICATION':
      return {
        ...state,
        applications: state.applications.filter(app => app.id !== action.payload)
      };

    case 'TOGGLE_ROADMAP_MILESTONE': {
      const idx = action.payload;
      const current = Boolean(state.roadmapProgress[idx]);
      return {
        ...state,
        roadmapProgress: {
          ...state.roadmapProgress,
          [idx]: !current
        }
      };
    }

    case 'UPDATE_RESUME_BUILDER':
      return {
        ...state,
        resumeBuilderData: {
          ...state.resumeBuilderData,
          ...action.payload
        }
      };

    case 'SAVE_RESUME_VERSION':
      return {
        ...state,
        savedResumes: [action.payload, ...state.savedResumes]
      };

    case 'UPDATE_USER_PROFILE':
      return {
        ...state,
        userProfile: {
          ...state.userProfile,
          ...action.payload
        }
      };

    case 'SET_COPILOT_MESSAGES':
      return { ...state, copilotMessages: action.payload };

    case 'ERROR':
      return { ...state, loading: false, error: action.payload };

    case 'RESET':
      return {
        analysis: null,
        loading: false,
        error: null,
        jobMatches: [],
        activeTab: 'overview',
        savedJobMatches: [],
        coverLetters: [],
        interviewHistory: [],
        copilotMessages: [],
        applications: DEFAULT_APPLICATIONS,
        roadmapProgress: {},
        resumeBuilderData: createResumeBuilder(action.user),
        savedResumes: [],
        userProfile: {
          fullName: action.user?.fullName || 'Candidate',
          title: '',
          email: action.user?.email || '',
          targetRole: '',
          experienceLevel: 'Entry'
        }
      };

    default:
      return state;
  }
}

export function AnalysisProvider({ children, user }) {
  const userId = user?.id;
  const storageKey = userId ? `${STORAGE_KEY}_${userId}` : `${STORAGE_KEY}_guest`;
  const [state, dispatch] = useReducer(reducer, { user, storageKey }, ({ user: currentUser, storageKey: currentStorageKey }) => createInitialState(currentUser, currentStorageKey));
  const [persistenceReady, setPersistenceReady] = useState(!userId);
  const [syncStatus, setSyncStatus] = useState('Browser only');
  const [remoteSyncEnabled, setRemoteSyncEnabled] = useState(false);

  useEffect(() => {
    if (!userId) {
      setPersistenceReady(true);
      setRemoteSyncEnabled(false);
      return undefined;
    }
    let active = true;
    setPersistenceReady(false);
    api.get('/auth/data')
      .then(({ data }) => {
        if (!active) return;
        if (data.state && typeof data.state === 'object') dispatch({ type: 'LOAD_PERSISTED_STATE', payload: data.state });
        setRemoteSyncEnabled(true);
      })
      .catch((error) => {
        console.error('Could not load saved workspace data:', error.message);
        if (active) setRemoteSyncEnabled(false);
      })
      .finally(() => { if (active) setPersistenceReady(true); });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (!persistenceReady) return undefined;
    const toSave = {
      analysis: state.analysis,
      jobMatches: state.jobMatches,
      activeTab: state.activeTab,
      savedJobMatches: state.savedJobMatches,
      coverLetters: state.coverLetters,
      interviewHistory: state.interviewHistory,
      copilotMessages: state.copilotMessages,
      applications: state.applications,
      roadmapProgress: state.roadmapProgress,
      resumeBuilderData: state.resumeBuilderData,
      savedResumes: state.savedResumes,
      userProfile: state.userProfile
    };
    try { localStorage.setItem(storageKey, JSON.stringify(toSave)); }
    catch (error) { console.warn('Could not cache workspace state:', error); }
    if (!userId || !remoteSyncEnabled) return undefined;
    const timer = window.setTimeout(() => {
      const body = { state: toSave };
      if (new Blob([JSON.stringify(body)]).size > 1048576) {
        setSyncStatus('Browser only — workspace exceeds 1 MB');
        return;
      }
      api.put('/auth/data', body).then(() => setSyncStatus('Saved to server and browser'))
        .catch(() => setSyncStatus('Server save failed — check your connection'));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    persistenceReady,
    remoteSyncEnabled,
    storageKey,
    userId,
    state.analysis,
    state.jobMatches,
    state.activeTab,
    state.savedJobMatches,
    state.coverLetters,
    state.interviewHistory,
    state.copilotMessages,
    state.applications,
    state.roadmapProgress,
    state.resumeBuilderData,
    state.savedResumes,
    state.userProfile
  ]);

  if (user && !persistenceReady) return <div className="min-h-screen bg-[#0A0B0B] flex items-center justify-center text-sm text-brand-muted">Loading your saved workspace…</div>;
  return <AnalysisContext.Provider value={{ state, dispatch, remoteSyncEnabled, syncStatus, storageKey }}>{children}</AnalysisContext.Provider>;
}

