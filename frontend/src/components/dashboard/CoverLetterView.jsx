import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { generateCoverLetter } from '../../services/api';
import {
  Mail,
  Sparkles,
  Copy,
  Check,
  Download,
  Trash2,
  RefreshCw,
  FolderPlus,
  FileText
} from 'lucide-react';

export default function CoverLetterView({ setActiveTab }) {
  const { state, dispatch } = useAnalysis();
  const analysis = state.analysis;
  const candidateName = analysis?.candidate_name || state.userProfile?.fullName || 'Candidate';
  const skills = analysis?.skills || state.resumeBuilderData?.skills || [];

  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [tone, setTone] = useState('Professional');
  const [jobDescription, setJobDescription] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await generateCoverLetter({
        candidateName,
        skills,
        experienceLevel: analysis?.experience_level || state.userProfile?.experienceLevel || 'unspecified',
        jobTitle,
        company,
        jobDescription,
        tone
      });
      if (res && res.coverLetter) {
        setCoverLetter(res.coverLetter);
      }
    } catch (err) {
      if (err.response?.data?.error) err.message = err.response.data.error;
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!coverLetter) return;
    navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!coverLetter) return;
    const blob = new Blob([coverLetter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Cover_Letter_${company}_${jobTitle.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    if (!coverLetter) return;
    const item = {
      id: `cl-${Date.now()}`,
      company,
      jobTitle,
      content: coverLetter,
      savedAt: Date.now(),
      date: new Date().toLocaleDateString()
    };
    dispatch({ type: 'SAVE_COVER_LETTER', payload: item });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleDeleteSaved = (id) => {
    dispatch({ type: 'DELETE_COVER_LETTER', payload: id });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#2C2B28] pb-6">
        <div>
        <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
          <Mail className="w-6 h-6 text-brand-purple" />
          Cover letter draft
        </h2>
        <p className="text-xs text-brand-muted mt-1">Use resume skills and details you provide. Check every claim before sending.</p>
        </div>
        <button type="button" onClick={() => setActiveTab?.('ask-ai')} className="shrink-0 text-xs text-brand-purple hover:text-brand-cyan">Back to Copilot</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Input Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-text">
              Application Parameters
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-brand-muted font-medium">Target Company</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Stripe, Linear"
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>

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
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-brand-muted font-medium">Voice & Tone</label>
              <div className="grid grid-cols-3 gap-2">
                {['Professional', 'Confident', 'Collaborative'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      tone === t
                        ? 'bg-brand-purple text-[#111110] border-brand-purple'
                        : 'bg-[#161615] text-brand-muted border-[#2C2B28] hover:text-brand-text'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-brand-muted font-medium">Target Role Keywords / Job Snippet</label>
              <textarea
                rows={5}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste key responsibilities or company mission statement..."
                className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] p-3 text-xs text-brand-text font-mono focus:outline-none focus:border-brand-purple"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-lg shadow-brand-purple/20 transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Generating Tailored Letter...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate AI Cover Letter</span>
                </>
              )}
            </button>
          </div>

          {/* Saved Cover Letters */}
          {state.coverLetters && state.coverLetters.length > 0 && (
            <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-text">Saved Letters</span>
                <span className="text-[10px] font-mono text-brand-muted">{state.coverLetters.length} Saved</span>
              </div>

              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {state.coverLetters.map((saved) => (
                  <div
                    key={saved.id}
                    className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28] flex items-center justify-between hover:border-brand-purple/30 transition-colors"
                  >
                    <div 
                      onClick={() => setCoverLetter(saved.content)}
                      className="space-y-0.5 cursor-pointer flex-1 mr-2"
                    >
                      <div className="text-xs font-bold text-brand-text truncate">
                        {saved.jobTitle} @ {saved.company}
                      </div>
                      <div className="text-[11px] text-brand-muted">{saved.date}</div>
                    </div>

                    <button
                      onClick={() => handleDeleteSaved(saved.id)}
                      className="text-brand-subtle hover:text-red-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Output: Live Editor & Preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-4">
            <div className="flex items-center justify-between border-b border-[#2C2B28] pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-purple flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>Generated Cover Letter</span>
              </span>

              {coverLetter && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#161615] hover:bg-[#272623] text-xs font-semibold text-brand-text border border-[#2C2B28]"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-brand-success" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#161615] hover:bg-[#272623] text-xs font-semibold text-brand-cyan border border-[#2C2B28]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>

                  <button
                    onClick={handleSave}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-purple/10 hover:bg-brand-purple/20 text-xs font-semibold text-brand-purple border border-brand-purple/30"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              )}
            </div>

            {savedNotice && (
              <div className="p-3 rounded-xl bg-brand-success/10 border border-brand-success/20 text-brand-success text-xs flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Saved to your Cover Letters archive!</span>
              </div>
            )}

            {coverLetter ? (
              <textarea
                rows={16}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                className="w-full bg-[#161615] rounded-2xl border border-[#2C2B28] p-5 text-xs text-brand-text leading-relaxed font-sans focus:outline-none focus:border-brand-purple"
              />
            ) : (
              <div className="py-24 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#161615] border border-[#2C2B28] text-brand-subtle flex items-center justify-center mx-auto">
                  <Mail className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-brand-text">No Cover Letter Generated Yet</h4>
                <p className="text-xs text-brand-muted max-w-sm mx-auto">
                  Fill in your target company and job details on the left, then click "Generate AI Cover Letter" to produce a non-generic, high-impact letter.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
