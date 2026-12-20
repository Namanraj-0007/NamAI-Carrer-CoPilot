import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { matchJobDescription } from '../../services/api';
import {
  Briefcase,
  Target,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  BookmarkPlus,
  Trash2,
  RefreshCw,
} from 'lucide-react';

const PRESET_JOBS = [
  {
    title: 'Frontend Engineer (example)',
    company: '',
    description: `Example role brief for comparison practice.\n\nResponsibilities: Build accessible web interfaces and reusable component systems.\n\nRequirements: React, TypeScript, modern JavaScript, performance optimization, accessible UI architecture, state management, API integration, and automated testing.`
  },
  {
    title: 'Full Stack Engineer (example)',
    company: '',
    description: `Example role brief for comparison practice.\n\nResponsibilities: Deliver product features across a web application and its APIs.\n\nRequirements: React, TypeScript, Node.js, REST APIs, relational databases, testing, and deployment workflows.`
  },
  {
    title: 'Backend Engineer (example)',
    company: '',
    description: `Example role brief for comparison practice.\n\nResponsibilities: Design and operate reliable service APIs and data workflows.\n\nRequirements: Node.js or Python, SQL, service testing, containers, observability, and cloud deployment fundamentals.`
  }
];

export default function JobMatcherView() {
  const { state, dispatch } = useAnalysis();
  const analysis = state.analysis;
  const resumeSkills = analysis?.skills || [];
  const resumeText = analysis?.executive_summary || '';

  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentMatch, setCurrentMatch] = useState(null);
  const [error, setError] = useState(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleApplyPreset = (preset) => {
    setJobTitle(preset.title);
    setCompany(preset.company);
    setJobDescription(preset.description);
    setCurrentMatch(null);
  };

  const handleRunMatch = async (e) => {
    if (e) e.preventDefault();
    if (!jobDescription.trim()) {
      setError('Please paste or select a job description.');
      return;
    }
    if (!analysis) {
      setError('Analyze your resume first so this comparison uses your actual skills and experience.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await matchJobDescription({
        resumeSkills,
        resumeText,
        jobDescription,
        jobTitle,
        company
      });
      if (res && res.match) {
        setCurrentMatch(res.match);
      }
    } catch (err) {
      if (err.response?.data?.error) err.message = err.response.data.error;
      setError(err.message || 'Job matching failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMatch = () => {
    if (!currentMatch) return;
    const item = {
      id: `match-${Date.now()}`,
      jobTitle: currentMatch.jobTitle || jobTitle,
      company: currentMatch.company || company,
      matchPercentage: currentMatch.matchPercentage,
      matchingSkills: currentMatch.matchingSkills,
      missingSkills: currentMatch.missingSkills,
      savedAt: Date.now(),
      date: new Date().toLocaleDateString()
    };
    dispatch({ type: 'SAVE_JOB_MATCH', payload: item });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleDeleteSaved = (id) => {
    dispatch({ type: 'DELETE_JOB_MATCH', payload: id });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="border-b border-[#2C2B28] pb-6">
        <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
          <Briefcase className="w-6 h-6 text-brand-purple" />
          Smart Job Description Matcher
        </h2>
        <p className="text-xs text-brand-muted mt-1">
          Benchmark your resume against specific target postings to identify missing keywords and qualification gaps.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Form: Input JD & Presets */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-brand-text">Target Job Information</span>
              <span className="text-[11px] text-brand-cyan">Your description or examples</span>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-brand-subtle uppercase">Illustrative briefs · not live vacancies</span>
              <div className="flex flex-wrap gap-2">
                {PRESET_JOBS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="px-2.5 py-1 rounded text-[11px] font-medium bg-[#161615] hover:bg-[#272623] border border-[#2C2B28] text-brand-muted hover:text-brand-text transition-colors"
                  >
                    {preset.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-brand-muted font-medium">Job Title</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-brand-muted font-medium">Company</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Optional company name"
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-brand-muted font-medium">Job Description / Requirements</label>
              <textarea
                rows={9}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description, responsibilities, and required qualifications..."
                className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] p-3.5 text-xs font-mono text-brand-text focus:outline-none focus:border-brand-purple placeholder:text-brand-subtle"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20">
                {error}
              </div>
            )}

            <button
              onClick={handleRunMatch}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-lg shadow-brand-purple/20 transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Comparing Skills & Keywords...</span>
                </>
              ) : (
                <>
                  <Target className="w-4 h-4" />
                  <span>Run Job Comparison</span>
                </>
              )}
            </button>
          </div>

          {/* Saved Comparisons Section */}
          {state.savedJobMatches && state.savedJobMatches.length > 0 && (
            <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-text">Saved Job Comparisons</span>
                <span className="text-[10px] font-mono text-brand-muted">{state.savedJobMatches.length} Saved</span>
              </div>

              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {state.savedJobMatches.map((saved) => (
                  <div
                    key={saved.id}
                    className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28] flex items-center justify-between hover:border-brand-purple/30 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-brand-text">
                        {saved.jobTitle}
                      </div>
                      <div className="text-[11px] text-brand-muted">
                        {saved.company} • {saved.date}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-brand-cyan px-2 py-0.5 rounded bg-brand-cyan/10">
                        {saved.matchPercentage}%
                      </span>
                      <button
                        onClick={() => handleDeleteSaved(saved.id)}
                        className="text-brand-subtle hover:text-red-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Output: Analysis Result */}
        <div className="lg:col-span-7">
          {currentMatch ? (
            <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-6">
              {/* Header Match Score Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2C2B28] pb-6">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-brand-purple uppercase tracking-wider">
                    Comparison Report
                  </div>
                  <h3 className="text-xl font-extrabold text-brand-text">
                    {currentMatch.jobTitle} at {currentMatch.company}
                  </h3>
                  <p className="text-xs text-brand-muted">
                    Evaluated against {resumeSkills.length} competencies extracted from your profile.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-center bg-[#161615] px-5 py-3 rounded-2xl border border-[#2C2B28]">
                    <div className="text-[10px] uppercase font-bold text-brand-muted">Match Score</div>
                    <div className="text-3xl font-mono font-black text-brand-cyan">
                      {currentMatch.matchPercentage}%
                    </div>
                  </div>
                  <button
                    onClick={handleSaveMatch}
                    className="p-3 rounded-xl bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple border border-brand-purple/30 transition-colors"
                    title="Save this comparison"
                  >
                    <BookmarkPlus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {savedSuccess && (
                <div className="p-3 rounded-xl bg-brand-success/10 border border-brand-success/20 text-brand-success text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Comparison saved to your portfolio history!</span>
                </div>
              )}

              {/* Matching vs Missing Skills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Matching Skills */}
                <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brand-success flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Matching Skills
                    </span>
                    <span className="text-xs font-mono text-brand-muted">
                      {currentMatch.matchingSkills?.length || 0}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(currentMatch.matchingSkills || []).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-brand-success/10 text-brand-success border border-brand-success/20"
                      >
                        ✓ {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Missing Skills */}
                <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brand-warning flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Missing Skills / Keywords
                    </span>
                    <span className="text-xs font-mono text-brand-muted">
                      {currentMatch.missingSkills?.length || 0}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(currentMatch.missingSkills || []).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-brand-warning/10 text-brand-warning border border-brand-warning/20"
                      >
                        + {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actionable Resume Modifications */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-text flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-purple" />
                  Suggested Resume Modifications
                </h4>
                <div className="space-y-2">
                  {(currentMatch.suggestedModifications || []).map((mod, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#161615] border border-[#2C2B28] text-xs text-brand-text leading-relaxed flex items-start gap-3"
                    >
                      <div className="w-5 h-5 rounded-md bg-brand-purple/10 text-brand-purple flex items-center justify-center font-bold font-mono text-xs flex-shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <span>{mod}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center rounded-3xl border border-dashed border-[#2C2B28] bg-[#161615]/30 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#22211F] border border-[#2C2B28] text-brand-subtle flex items-center justify-center">
                <Target className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-brand-text">No Comparison Active</h4>
              <p className="text-xs text-brand-muted max-w-sm">
                Paste a target job description on the left or select a quick preset, then click "Run Job Comparison" to see your match score and gap analysis.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
