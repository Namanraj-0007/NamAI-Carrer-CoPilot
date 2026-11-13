import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAnalysis } from '../store/AnalysisContext';
import SkillChart from '../components/SkillChart';
import JobMatchList from '../components/JobMatchList';
import Roadmap from '../components/Roadmap';
import Chatbot from '../components/Chatbot';
import { 
  ArrowLeftIcon, 
  LightBulbIcon,
  ChatBubbleLeftRightIcon,
  PrinterIcon,
  SparklesIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  CheckCircleIcon,
  XCircleIcon,
  DocumentMagnifyingGlassIcon,
  ExclamationCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  LinkIcon,
  ShieldCheckIcon,
  BriefcaseIcon
} from '@heroicons/react/24/outline';
import { getJobMatches, analyzeResume } from '../services/api';

const SAMPLE_DEMO_RESUME = `
ALEX CHEN
Full Stack Software Engineer | alex.chen@example.com | San Francisco, CA | github.com/alexchen | linkedin.com/in/alexchen

PROFESSIONAL SUMMARY
Dynamic Full Stack Engineer with 4+ years of hands-on experience building high-throughput web applications using React, TypeScript, Node.js, Express, and PostgreSQL. Proven track record of architecting scalable microservices, leading frontend performance optimizations, and implementing CI/CD pipelines.

TECHNICAL SKILLS
- Frontend: React, Next.js, TypeScript, JavaScript (ES6+), Tailwind CSS, HTML5, CSS3, Redux Toolkit
- Backend: Node.js, Express, REST APIs, GraphQL, PostgreSQL, MongoDB, Redis
- DevOps & Tools: Docker, AWS (S3, EC2), Git, GitHub Actions, Jest, Webpack, Vite

PROFESSIONAL EXPERIENCE
Senior Frontend Engineer | TechFlow Solutions | 2022 - Present
- Architected and delivered a component design system in React and Tailwind CSS used by 18 engineers across 4 cross-functional teams.
- Optimized core web vitals and bundle size, reducing Largest Contentful Paint (LCP) by 42% and increasing mobile conversion by 18%.
- Implemented state management using Redux Toolkit and React Query to handle complex real-time dashboard data streams.

Full Stack Software Engineer | CloudScale Labs | 2020 - 2022
- Developed scalable backend RESTful endpoints in Node.js and Express, supporting 50,000+ daily active users.
- Designed PostgreSQL schema with indexing and query tuning, improving database response latency by 35%.
- Integrated automated testing suites with Jest, increasing code coverage from 60% to 88%.

EDUCATION & CERTIFICATIONS
B.S. in Computer Science | University of California, Berkeley | 2020
AWS Certified Developer - Associate | 2023
`;

export default function Dashboard() {
  const { state, dispatch } = useAnalysis();
  const [chatOpen, setChatOpen] = useState(false);
  const [copiedBulletIdx, setCopiedBulletIdx] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'skills', 'jobs', 'roadmap', 'ats'
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    const existingMatches = state.analysis?.jobMatches || state.jobMatches;
    if (!existingMatches || existingMatches.length === 0) {
      getJobMatches()
        .then(data => {
          if (data && data.matches) {
            dispatch({ type: 'JOB_MATCHES_SUCCESS', payload: data.matches });
          }
        })
        .catch(() => {});
    }
  }, [state.analysis, state.jobMatches, dispatch]);

  const handleCopyBullet = (text, idx) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedBulletIdx(idx);
      setTimeout(() => setCopiedBulletIdx(null), 2000);
    } catch {}
  };

  const handleLoadSample = async () => {
    setDemoLoading(true);
    dispatch({ type: 'LOADING' });
    try {
      const res = await analyzeResume(SAMPLE_DEMO_RESUME);
      if (res && res.analysis) {
        dispatch({ type: 'ANALYSIS_SUCCESS', payload: res.analysis });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDemoLoading(false);
    }
  };

  // If no analysis is in context
  if (!state.analysis) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 px-4 space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center mx-auto text-indigo-500 border border-indigo-200/50 dark:border-indigo-800/50 shadow-sm">
          <DocumentMagnifyingGlassIcon className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100">
            No Resume Analysis Loaded
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Upload your resume PDF to unlock your ATS compatibility score, role matches, bullet rewrites, and career roadmap.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <Link 
            to="/upload" 
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-7 py-3.5 rounded-2xl font-bold shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Upload Resume</span>
          </Link>

          <button 
            onClick={handleLoadSample}
            disabled={demoLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 glass-card px-7 py-3.5 rounded-2xl font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border shadow-sm disabled:opacity-50"
          >
            <SparklesIcon className="w-4 h-4 text-indigo-500" />
            <span>{demoLoading ? 'Analyzing Sample...' : 'Try With Sample Resume'}</span>
          </button>
        </div>
      </div>
    );
  }

  const analysis = state.analysis || {};
  const candidateName = analysis.candidate_name || 'Candidate';
  const email = analysis.email || '';
  const phone = analysis.phone || '';
  const links = Array.isArray(analysis.links) ? analysis.links : [];
  const score = Number(analysis.resume_score) || 70;
  const extractedSkills = Array.isArray(analysis.skills) ? analysis.skills : [];
  const skillsByCategory = analysis.skills_by_category || {};
  const missingSkills = Array.isArray(analysis.missing_skills) ? analysis.missing_skills : [];
  const domain = analysis.domain || 'Software Development';
  const experience_level = analysis.experience_level || 'Mid';
  const recommended_roles = Array.isArray(analysis.recommended_roles) ? analysis.recommended_roles : [];
  const roadmap = Array.isArray(analysis.roadmap) ? analysis.roadmap : [];
  const jobMatches = analysis.jobMatches || state.jobMatches || [];
  const strengths = Array.isArray(analysis.strengths) ? analysis.strengths : [];
  const weaknesses = Array.isArray(analysis.weaknesses) ? analysis.weaknesses : [];
  const ats_tips = Array.isArray(analysis.ats_tips) ? analysis.ats_tips : [];
  const bullet_rewrites = Array.isArray(analysis.bullet_rewrites) ? analysis.bullet_rewrites : [];
  const executiveSummary = analysis.executive_summary || analysis.suggestions || '';
  const atsBreakdown = analysis.ats_breakdown || {
    keyword_score: 80,
    impact_score: 65,
    formatting_score: 90,
    action_verbs_score: 75
  };
  const sectionsDetected = analysis.sections_detected || {
    contact_info: true,
    summary: true,
    experience: true,
    skills: true,
    education: true,
    projects: false,
    certifications: false
  };

  const getScoreVerdict = (s) => {
    if (s >= 85) return { label: 'Top Tier (ATS Ready)', color: 'text-emerald-600 dark:text-emerald-400', badgeBg: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' };
    if (s >= 70) return { label: 'Strong Competitive Profile', color: 'text-indigo-600 dark:text-indigo-400', badgeBg: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800' };
    return { label: 'Optimization Recommended', color: 'text-amber-600 dark:text-amber-400', badgeBg: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800' };
  };

  const verdict = getScoreVerdict(score);

  return (
    <div className="space-y-8 pb-16">
      {/* Candidate Profile & Top Navigation */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-sm border space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/60 pb-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-2xl font-black shadow-md flex-shrink-0">
              {candidateName.charAt(0).toUpperCase()}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  {candidateName}
                </h1>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${verdict.badgeBg}`}>
                  {verdict.label}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {experience_level} Stage
                </span>
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Specialization: <strong className="text-slate-900 dark:text-slate-200">{domain}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto no-print">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl glass-card text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border transition-all"
              title="Print or Save Report as PDF"
            >
              <PrinterIcon className="w-4 h-4" />
              <span>Print Official Report</span>
            </button>

            <button
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all hover:-translate-y-0.5"
            >
              <ChatBubbleLeftRightIcon className="w-4 h-4" />
              <span>Ask AI Copilot</span>
            </button>
          </div>
        </div>

        {/* Contact Info & Meta Badges */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          {email && (
            <div className="flex items-center gap-1.5">
              <EnvelopeIcon className="w-4 h-4 text-slate-400" />
              <span>{email}</span>
            </div>
          )}
          {phone && (
            <div className="flex items-center gap-1.5">
              <PhoneIcon className="w-4 h-4 text-slate-400" />
              <span>{phone}</span>
            </div>
          )}
          {links.map((link, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
              <LinkIcon className="w-3.5 h-3.5" />
              <span className="truncate max-w-[200px]">{link.replace(/^https?:\/\//, '')}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5 ml-auto text-slate-400">
            <span>Verified: {new Date().toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
          </div>
        </div>
      </div>

      {/* 4-Pillar ATS Compatibility Breakdown */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-sm border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200/50 dark:border-indigo-800/50">
              <ShieldCheckIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                ATS Compatibility & Quality Audit
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automated parsing diagnostic across 4 core recruitment metrics
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold text-slate-500">Overall ATS Score:</span>
            <span className="text-3xl font-black gradient-text">{score}/100</span>
          </div>
        </div>

        {/* 4 Pillars Progress Meters */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: 'Keywords & Hard Skills',
              score: atsBreakdown.keyword_score,
              desc: `${extractedSkills.length} relevant technical keywords matched`
            },
            {
              title: 'Quantifiable Impact',
              score: atsBreakdown.impact_score,
              desc: 'Presence of metrics, %, and revenue metrics'
            },
            {
              title: 'Formatting & Sections',
              score: atsBreakdown.formatting_score,
              desc: 'Standard parseable ATS hierarchy'
            },
            {
              title: 'Action Verbs Strength',
              score: atsBreakdown.action_verbs_score,
              desc: 'Ratio of active leadership verbs to passive'
            }
          ].map((item, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{item.title}</span>
                <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{item.score}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(Math.max(item.score, 0), 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Section Verification Checklist */}
        <div className="pt-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Section Hierarchy Detection
          </p>
          <div className="flex flex-wrap gap-2.5">
            {[
              { name: 'Contact Info', found: sectionsDetected.contact_info },
              { name: 'Work Experience', found: sectionsDetected.experience },
              { name: 'Technical Skills', found: sectionsDetected.skills },
              { name: 'Education', found: sectionsDetected.education },
              { name: 'Projects', found: sectionsDetected.projects },
              { name: 'Summary / Profile', found: sectionsDetected.summary },
              { name: 'Certifications', found: sectionsDetected.certifications }
            ].map((sec, idx) => (
              <span 
                key={idx}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  sec.found 
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200/60 dark:border-slate-700/60'
                }`}
              >
                {sec.found ? <CheckCircleIcon className="w-4 h-4 text-emerald-500" /> : <XCircleIcon className="w-4 h-4 text-slate-400" />}
                <span>{sec.name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Executive Summary Diagnostic */}
      {executiveSummary && (
        <div className="glass-card rounded-3xl p-6 sm:p-7 shadow-sm border border-indigo-200/60 dark:border-indigo-900/50 bg-gradient-to-r from-indigo-50/30 to-purple-50/30 dark:from-indigo-950/20 dark:to-purple-950/20 space-y-2">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <SparklesIcon className="w-5 h-5" />
            <h4 className="text-xs font-bold uppercase tracking-wider">
              Diagnostic Assessment & Recruiter Perception
            </h4>
          </div>
          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-normal">
            {executiveSummary}
          </p>
        </div>
      )}

      {/* Navigation Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200/60 dark:border-slate-800/60 text-xs font-semibold no-print">
        {[
          { id: 'all', label: 'Complete Overview' },
          { id: 'skills', label: `Skills & Gaps (${extractedSkills.length})` },
          { id: 'jobs', label: `Target Roles (${jobMatches.length})` },
          { id: 'roadmap', label: `Learning Roadmap (${roadmap.length}w)` },
          { id: 'ats', label: 'ATS & Bullet Rewrites' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Overview / All Visuals */}
      {(activeTab === 'all' || activeTab === 'skills' || activeTab === 'jobs') && (
        <div className="grid lg:grid-cols-2 gap-8">
          <SkillChart extractedSkills={extractedSkills} missingSkills={missingSkills} />
          <JobMatchList matches={jobMatches} />
        </div>
      )}

      {/* Categorized Skills Breakdown */}
      {(activeTab === 'all' || activeTab === 'skills') && Object.keys(skillsByCategory).length > 0 && (
        <div className="glass-card rounded-3xl p-7 shadow-sm border space-y-5">
          <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400">
            <BriefcaseIcon className="w-5 h-5" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Categorized Technical Inventory
            </h3>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(skillsByCategory).map(([category, items]) => (
              <div key={category} className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{category}</p>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((sk, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium border border-indigo-200/40 dark:border-indigo-800/40">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Skills Exploration */}
      {(activeTab === 'all' || activeTab === 'skills') && (
        <div className="grid md:grid-cols-2 gap-8">
          {/* Strengths Card */}
          <div className="glass-card rounded-3xl p-7 shadow-sm border space-y-4">
            <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircleIcon className="w-6 h-6" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Key Profile Strengths
              </h3>
            </div>
            <div className="space-y-2.5">
              {strengths.map((str, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/50 text-xs leading-relaxed text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                  <span>{str}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Weaknesses Card */}
          <div className="glass-card rounded-3xl p-7 shadow-sm border space-y-4">
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
              <ExclamationCircleIcon className="w-6 h-6" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Target Areas for Growth
              </h3>
            </div>
            <div className="space-y-2.5">
              {weaknesses.map((wk, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/50 text-xs leading-relaxed text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                  <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                  <span>{wk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Roles */}
          {recommended_roles.length > 0 && (
            <div className="glass-card rounded-3xl p-6 shadow-sm border space-y-3 md:col-span-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <span>💼</span> Suggested Career Trajectories
              </h3>
              <div className="flex flex-wrap gap-2">
                {recommended_roles.map((r, i) => (
                  <span key={i} className="px-3.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold border border-indigo-200/50 dark:border-indigo-800/40">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Roadmap & ATS Rewrites */}
      {(activeTab === 'all' || activeTab === 'roadmap' || activeTab === 'ats') && (
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Roadmap */}
          <Roadmap roadmap={roadmap} />

          {/* AI Career Insights & Bullet Rewrites */}
          <div className="glass-card rounded-3xl p-7 sm:p-8 shadow-sm border space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-200/60 dark:border-slate-800/60 pb-5">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200/50 dark:border-amber-800/50">
                <LightBulbIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  ATS & Impact Bullet Optimizations
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rewrites formatted with STAR method (Situation, Task, Action, Result)
                </p>
              </div>
            </div>

            {/* ATS Tips List */}
            {ats_tips.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  ATS Best Practices
                </p>
                <div className="space-y-2">
                  {ats_tips.map((tip, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-700 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                      <span className="text-indigo-500 font-bold">✓</span>
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bullet Rewrites with Diagnostic Critique */}
            {bullet_rewrites.length > 0 && (
              <div className="space-y-3 pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Impact Bullet Transformations
                </p>
                <div className="space-y-4">
                  {bullet_rewrites.map((rw, idx) => (
                    <div 
                      key={idx}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-2.5 shadow-sm"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-rose-600 dark:text-rose-400">Original Bullet: </span>
                          <span>"{rw.original}"</span>
                        </div>
                        {rw.critique && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg border border-amber-200/50 dark:border-amber-800/50">
                            <strong>Diagnostic: </strong>{rw.critique}
                          </div>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border-l-4 border-indigo-500 text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed font-medium">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Optimized (Google XYZ): </span>
                        <span>{rw.improved}</span>
                      </div>

                      <div className="flex justify-end pt-1 no-print">
                        <button
                          onClick={() => handleCopyBullet(rw.improved, idx)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors"
                        >
                          {copiedBulletIdx === idx ? (
                            <>
                              <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-600">Copied to Clipboard!</span>
                            </>
                          ) : (
                            <>
                              <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                              <span>Copy Rewrite</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Chat Trigger Button */}
      {!chatOpen && (
        <div className="fixed bottom-6 right-6 z-40 no-print">
          <button 
            onClick={() => setChatOpen(true)}
            className="group flex items-center gap-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-5 py-3.5 rounded-full shadow-2xl shadow-indigo-500/30 transition-all hover:scale-105"
            aria-label="Open AI Career Copilot Chat"
          >
            <SparklesIcon className="w-5 h-5 text-amber-300 animate-pulse" />
            <span className="text-xs sm:text-sm font-bold">Ask AI Copilot</span>
          </button>
        </div>
      )}

      {/* Chatbot Drawer */}
      {chatOpen && (
        <Chatbot isOpen={chatOpen} onClose={() => setChatOpen(false)} />
      )}
    </div>
  );
}
