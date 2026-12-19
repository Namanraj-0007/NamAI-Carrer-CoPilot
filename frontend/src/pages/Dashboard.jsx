import React, { lazy, Suspense, useRef, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAnalysis } from '../store/useAnalysis';
import { checkHealth } from '../services/api';
import Sidebar from '../components/dashboard/Sidebar';
const OverviewView = lazy(() => import('../components/dashboard/OverviewView'));
const SavedAnalysesView = lazy(() => import('../components/dashboard/SavedAnalysesView'));
const ResumeAnalyzerView = lazy(() => import('../components/dashboard/ResumeAnalyzerView'));
const JobMatcherView = lazy(() => import('../components/dashboard/JobMatcherView'));
const AskAIView = lazy(() => import('../components/dashboard/AskAIView'));
const ResumeBuilderView = lazy(() => import('../components/dashboard/ResumeBuilderView'));
const CoverLetterView = lazy(() => import('../components/dashboard/CoverLetterView'));
const SkillGapView = lazy(() => import('../components/dashboard/SkillGapView'));
const RoadmapView = lazy(() => import('../components/dashboard/RoadmapView'));
const InterviewSimulatorView = lazy(() => import('../components/dashboard/InterviewSimulatorView'));
const ApplicationTrackerView = lazy(() => import('../components/dashboard/ApplicationTrackerView'));
const SettingsView = lazy(() => import('../components/dashboard/SettingsView'));
const CareerDevelopmentView = lazy(() => import('../components/dashboard/CareerDevelopmentView'));
import {
  Menu,
  MessageSquareText,
  FileText,
} from 'lucide-react';
import AIConsentNotice from '../components/auth/AIConsentNotice';

export default function Dashboard() {
  const { state, dispatch } = useAnalysis();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState(tabFromUrl || state.activeTab || 'overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(() => window.matchMedia('(min-width: 1440px)').matches);
  const [copilotWidth, setCopilotWidth] = useState(360);
  const [systemHealth, setSystemHealth] = useState(null);
  const resizeStart = useRef(null);

  // Sync tab with URL query parameter
  const setActiveTab = (tabId) => {
    if (tabId === 'ask-ai') setCopilotOpen(false);
    setActiveTabState(tabId);
    setSearchParams({ tab: tabId });
    dispatch({ type: 'SET_ACTIVE_TAB', payload: tabId });
  };

  useEffect(() => {
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTabState(tabFromUrl);
    }
  }, [tabFromUrl, activeTab]);

  useEffect(() => {
    let active = true;
    checkHealth().then((health) => { if (active) setSystemHealth(health); });
    return () => { active = false; };
  }, []);

  // Render the current active view component
  const renderActiveView = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewView setActiveTab={setActiveTab} openCopilot={() => setCopilotOpen(true)} />;
      case 'analyzer':
        return <ResumeAnalyzerView setActiveTab={setActiveTab} openCopilot={() => setCopilotOpen(true)} />;
      case 'saved-analyses':
        return <SavedAnalysesView setActiveTab={setActiveTab} />;
      case 'matcher':
        return <JobMatcherView />;
      case 'ask-ai':
        return <AskAIView setActiveTab={setActiveTab} />;
      case 'builder':
        return <ResumeBuilderView />;
      case 'cover-letter':
        return <CoverLetterView setActiveTab={setActiveTab} />;
      case 'skill-gap':
        return <SkillGapView setActiveTab={setActiveTab} />;
      case 'roadmap':
        return <RoadmapView setActiveTab={setActiveTab} />;
      case 'development':
        return <CareerDevelopmentView setActiveTab={setActiveTab} />;
      case 'interview':
        return <InterviewSimulatorView setActiveTab={setActiveTab} />;
      case 'tracker':
        return <ApplicationTrackerView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <OverviewView setActiveTab={setActiveTab} openCopilot={() => setCopilotOpen(true)} />;
    }
  };

  const candidateName = state.analysis?.candidate_name || state.userProfile?.fullName || 'Candidate';
  const pageTitles = { overview: 'Overview', analyzer: 'Resume intelligence', 'saved-analyses': 'Saved analyses', matcher: 'Job description match', development: 'Skill gap analysis', 'ask-ai': 'Conversations', builder: 'Resume builder', 'cover-letter': 'Cover letter', 'skill-gap': 'Skill gap analysis', roadmap: 'Career roadmap', interview: 'Interview preparation', tracker: 'Applications', settings: 'Settings' };

  const handleResizeStart = (event) => {
    resizeStart.current = { x: event.clientX, width: copilotWidth };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handleResizeMove = (event) => {
    if (!resizeStart.current) return;
    const next = resizeStart.current.width + resizeStart.current.x - event.clientX;
    setCopilotWidth(Math.max(300, Math.min(520, next)));
  };

  return (
    <div className="workspace-shell flex h-dvh overflow-hidden antialiased" style={{ '--copilot-column': copilotOpen ? `${copilotWidth}px` : '0px' }}>
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Content Area */}
      <div className="workspace-main flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="workspace-topbar flex min-h-14 shrink-0 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="workspace-icon-button workspace-menu-button"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div><p className="hidden text-[11px] text-brand-muted sm:block">NamAI / {activeTab.replace('-', ' ')}</p><h1>{pageTitles[activeTab] || 'Overview'}</h1></div>
          </div>

          <div className="flex items-center gap-3">
            {systemHealth?.status === 'OK' && <span className="hidden border border-brand-border px-2.5 py-1.5 text-[9px] font-mono text-brand-muted md:inline-flex" title={systemHealth.hasApiKey ? 'Groq AI is configured' : 'Using local heuristic and template responses'}>{systemHealth.hasApiKey ? 'Groq AI' : 'Local mode'}</span>}
            <button
              onClick={() => setActiveTab('analyzer')}
              className="workspace-primary min-h-9"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Analyze resume</span><span className="sm:hidden">Analyze</span>
            </button>

            <button type="button" onClick={() => setCopilotOpen((open) => !open)} aria-expanded={copilotOpen} aria-controls="workspace-copilot" className={`workspace-copilot-toggle ${copilotOpen ? 'is-open' : ''}`}><MessageSquareText size={15} /><span className="hidden sm:inline">Copilot</span></button>
            <button type="button" onClick={() => setActiveTab('settings')} aria-label={`Account settings for ${candidateName}`} className="workspace-account-button">{candidateName.charAt(0).toUpperCase()}</button>
          </div>
        </header>

        {/* View Container */}
        <main className="workspace-content min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          <AIConsentNotice />
          <Suspense fallback={<div className="py-12 text-center text-sm text-brand-muted">Loading section…</div>}>
            {renderActiveView()}
          </Suspense>
        </main>
      </div>

      {copilotOpen && <>
        <button type="button" className="copilot-scrim" aria-label="Close Copilot" onClick={() => setCopilotOpen(false)} />
        <aside id="workspace-copilot" className="workspace-copilot-panel" style={{ '--copilot-width': `${copilotWidth}px` }} aria-label="Career Copilot">
          <div className="copilot-resize-handle" role="separator" aria-label="Resize Copilot panel" aria-orientation="vertical" tabIndex={0} onPointerDown={handleResizeStart} onPointerMove={handleResizeMove} onPointerUp={() => { resizeStart.current = null; }} onKeyDown={(event) => { if (event.key === 'ArrowLeft') setCopilotWidth((width) => Math.min(520, width + 16)); if (event.key === 'ArrowRight') setCopilotWidth((width) => Math.max(300, width - 16)); }} />
          <Suspense fallback={<div className="copilot-panel-loading">Loading Copilot…</div>}><AskAIView compact onClose={() => setCopilotOpen(false)} setActiveTab={setActiveTab} /></Suspense>
        </aside>
      </>}
    </div>
  );
}
