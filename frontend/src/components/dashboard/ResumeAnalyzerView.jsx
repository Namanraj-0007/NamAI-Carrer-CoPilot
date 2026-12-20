import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { uploadResume, analyzeResume } from '../../services/api';
import { useDropzone } from 'react-dropzone';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Printer,
  Sparkles,
  ArrowRight,
  MessageSquareText,
  ShieldCheck,
  RefreshCw,
  BookOpen
} from 'lucide-react';

function readableRequestError(error, fallback) {
  const apiMessage = error.response?.data?.error;
  if (typeof apiMessage === 'string' && apiMessage.trim()) return apiMessage;
  if (!error.response) return 'Could not reach the NamAI server. Check your connection and try again.';
  return fallback;
}

export default function ResumeAnalyzerView({ setActiveTab, openCopilot, compact }) {
  const { state, dispatch } = useAnalysis();
  const analysis = state.analysis;

  const [activeInputTab, setActiveInputTab] = useState('upload'); // 'upload', 'paste'
  const [pasteText, setPasteText] = useState('');
  const [loading, setLoading] = useState(false);
  const [stepText, setStepText] = useState('');
  const [truncated, setTruncated] = useState(false);
  const [error, setError] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [documentLabel, setDocumentLabel] = useState('');

  const handleCopyBullet = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const runAnalysis = async (text, truncated = false) => {
    setPreviewText(text.slice(0, 2400));
    setLoading(true);
    setError(null);
    setStepText('Extracting text and identifying document sections...');
    try {
      setStepText('Running AI heuristic and semantic skill parsing...');
      const res = await analyzeResume(text);
      if (res && res.analysis) {
        dispatch({ type: 'ANALYSIS_SUCCESS', payload: { ...res.analysis, analyzedAt: Date.now(), truncated } });
      } else {
        throw new Error('Analysis failed to return structured data');
      }
    } catch (err) {
      setError(readableRequestError(err, 'Resume analysis failed. Please try again.'));
    } finally {
      setLoading(false);
      setStepText('');
    }
  };

  const onDrop = async (acceptedFiles, fileRejections) => {
    if (!acceptedFiles || acceptedFiles.length === 0) {
      const rejection = fileRejections?.[0];
      if (rejection) {
        const tooLarge = rejection.errors.some((item) => item.code === 'file-too-large');
        setError(tooLarge ? 'PDF must be 5 MB or smaller.' : 'Choose a readable PDF file.');
      }
      return;
    }
    const file = acceptedFiles[0];
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF documents are supported for direct upload.');
      return;
    }

    setLoading(true);
    setError(null);
    setDocumentLabel(file.name);
    setStepText(`Uploading ${file.name} to extraction engine...`);

    try {
      const formData = new FormData();
      formData.append('resume', file);
      const uploadRes = await uploadResume(formData);
      if (!uploadRes.text) {
        throw new Error('Could not extract readable text from PDF. Try copy-pasting the text.');
      }
      setTruncated(uploadRes.truncated);
      setPreviewText(uploadRes.text.slice(0, 2400));
      await runAnalysis(uploadRes.text, uploadRes.truncated);
    } catch (err) {
      setError(readableRequestError(err, 'PDF processing failed. You can paste the text manually.'));
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: 5 * 1024 * 1024,
    maxFiles: 1
  });

  const handlePasteSubmit = (e) => {
    e.preventDefault();
    if (!pasteText.trim()) {
      setError('Please paste your resume text before analyzing.');
      return;
    }
    runAnalysis(pasteText.trim());
  };

  if (compact) return <section className="overview-section text-center">
    <div {...getRootProps()} className="cursor-pointer rounded-lg border border-dashed border-brand-muted p-8">
      <input {...getInputProps()} />
      <UploadCloud className="mx-auto mb-2" />
      {loading ? stepText : 'Drop a resume PDF here or browse files · up to 5 MB'}
    </div>
    {error && <p role="alert">{error} <button onClick={() => setActiveTab('analyzer')}>Retry in analyzer</button></p>}
  </section>;

  return (
    <div className="space-y-6">
      {/* Top Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2C2B28] pb-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-brand-text flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-brand-purple" />
            Resume intelligence
          </h2>
          <p className="text-xs text-brand-muted mt-1">Review the document, detected skills, and evidence gaps.</p>
        </div>

        {analysis && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#22211F] hover:bg-[#272623] text-brand-text text-xs font-semibold border border-[#2C2B28] transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-brand-cyan" />
              <span>Export ATS Report</span>
            </button>
            <button
              onClick={() => setActiveInputTab(activeInputTab === 'upload' ? 'paste' : 'upload')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple text-xs font-semibold border border-brand-purple/30 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-analyze</span>
            </button>
            <button type="button" onClick={() => setActiveTab?.('matcher')} className="workspace-action min-h-9 px-3 text-[11px]"><ArrowRight size={14} />Compare job</button>
            <button type="button" onClick={openCopilot} className="workspace-action min-h-9 px-3 text-[11px]"><MessageSquareText size={14} />Ask Copilot</button>
          </div>
        )}
      </div>

      <div className={analysis ? 'grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)]' : 'space-y-6'}>
      {/* Input Options (Upload PDF / Paste Text / Try Sample) */}
      <div className={`glass-card p-5 sm:p-6 border border-[#2C2B28] ${analysis ? 'xl:sticky xl:top-24 xl:self-start' : ''}`}>
        <div className="flex items-center justify-between gap-3 border-b border-[#2C2B28] pb-4 mb-6">
          <div className="flex items-center gap-2">
            <div>
              <p className="eyebrow">Your document</p>
              <p className="mt-1 text-sm font-semibold text-brand-text">Add or update resume</p>
            </div>
            <button
              onClick={() => setActiveInputTab('upload')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeInputTab === 'upload'
                  ? 'bg-brand-purple text-[#111110] shadow-md shadow-brand-purple/20'
                  : 'text-brand-muted hover:text-brand-text bg-[#161615]'
              }`}
            >
              Upload PDF
            </button>
            <button
              onClick={() => setActiveInputTab('paste')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeInputTab === 'paste'
                  ? 'bg-brand-purple text-[#111110] shadow-md shadow-brand-purple/20'
                  : 'text-brand-muted hover:text-brand-text bg-[#161615]'
              }`}
            >
              Paste Resume Text
            </button>
          </div>

        </div>

        {(truncated || analysis?.truncated) && <p role="status">Only the first 16,000 characters were analyzed.</p>}
        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-3 mb-6">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-purple/20 border border-brand-purple/40 text-brand-purple flex items-center justify-center mx-auto animate-spin">
              <RefreshCw className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-brand-text">Analyzing Resume</h4>
              <p className="text-xs text-brand-muted font-mono animate-pulse">{stepText}</p>
            </div>
          </div>
        ) : activeInputTab === 'upload' ? (
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
              isDragActive
                ? 'border-brand-purple bg-brand-purple/10'
                : 'border-[#2C2B28] hover:border-brand-purple/50 bg-[#161615]/50'
            }`}
          >
            <input {...getInputProps()} />
            <div className="w-14 h-14 rounded-2xl bg-[#22211F] border border-[#2C2B28] text-brand-purple flex items-center justify-center mx-auto mb-4">
              <UploadCloud className="w-7 h-7 text-brand-cyan" />
            </div>
            <h4 className="text-sm font-bold text-brand-text">
              {isDragActive ? 'Drop your PDF here' : 'Drag & drop your resume PDF here, or click to browse'}
            </h4>
            <p className="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
              PDF up to 5 MB. Text is extracted for analysis; the uploaded file is not retained.
            </p>
          </div>
        ) : (
          <form onSubmit={handlePasteSubmit} className="space-y-4">
            <textarea
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste your resume text here…"
              className="w-full rounded-2xl bg-[#161615] border border-[#2C2B28] p-4 text-xs font-mono text-brand-text focus:outline-none focus:border-brand-purple transition-colors placeholder:text-brand-subtle"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !pasteText.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold transition-all disabled:opacity-50"
              >
                <span>Analyze Text</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
        {analysis && <div className="mt-6 space-y-3 border-t border-brand-border pt-5">
          <div><p className="eyebrow">Document preview</p><p className="mt-1 truncate text-xs text-brand-muted">{documentLabel || 'Resume text from this session'}</p></div>
          {previewText ? <pre className="max-h-56 overflow-auto whitespace-pre-wrap border border-brand-border bg-[#161615] p-3 font-mono text-[10px] leading-relaxed text-brand-muted">{previewText}{previewText.length >= 2400 ? '\n…' : ''}</pre> : <p className="text-xs leading-relaxed text-brand-muted">Source text is not cached in this browser session. Add the document again to preview its text.</p>}
          {state.savedResumes?.length > 0 && <div className="border-t border-brand-border pt-4"><p className="data-label">Saved resume versions</p><ul className="mt-2 space-y-2">{state.savedResumes.slice(0, 4).map((resume) => <li key={resume.id} className="flex justify-between gap-3 text-[11px]"><span className="truncate text-brand-text">{resume.name}</span><span className="shrink-0 text-brand-subtle">{resume.date}</span></li>)}</ul></div>}
        </div>}
      </div>

      {analysis && <nav className="resume-analysis-nav" aria-label="Resume analysis sections">
        <a href="#resume-summary">Summary</a><a href="#resume-structure">Structure</a><a href="#resume-skills">Skills</a><a href="#resume-improvements">Improvements</a>
      </nav>}

      {/* Analysis Output Section */}
      {analysis && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Candidate Profile Header Card */}
          <div id="resume-summary" className="glass-card p-5 sm:p-7 border border-[#2C2B28] space-y-6 xl:col-span-2">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#2C2B28] pb-6">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-md border border-brand-border bg-[#272623] flex items-center justify-center text-brand-purple text-lg font-semibold flex-shrink-0">
                  {(analysis.candidate_name || 'C').charAt(0).toUpperCase()}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-2xl font-extrabold text-brand-text">
                      {analysis.candidate_name || 'Candidate Profile'}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-purple/10 border border-brand-purple/30 text-brand-purple">
                      {analysis.domain || 'Domain not detected'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#161615] border border-[#2C2B28] text-brand-muted">
                      {analysis.experience_level || 'Experience level not detected'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-brand-muted pt-1">
                    {analysis.email && <span>📧 {analysis.email}</span>}
                    {analysis.phone && <span>📞 {analysis.phone}</span>}
                  </div>
                </div>
              </div>

              {/* Score Pill */}
              <div className="flex items-center gap-4 bg-[#161615] p-4 rounded-2xl border border-[#2C2B28]">
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold text-brand-muted tracking-wider">
                    Resume estimate
                  </div>
                  <div className="text-xs text-brand-cyan font-medium">Local heuristic</div>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-brand-purple/10 border border-brand-purple/30 text-brand-purple flex items-center justify-center font-mono text-2xl font-black">
                  {analysis.resume_score ?? '—'}
                </div>
              </div>
            </div>

            {/* Estimated ATS Compatibility Disclaimer Alert */}
            <div className="p-4 border-l-2 border-brand-purple bg-[#272623] flex items-start gap-3 text-xs text-brand-muted">
              <ShieldCheck className="w-4 h-4 text-brand-cyan flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-brand-text">Estimate, not an ATS result: </span>
                This local assessment looks at resume language and structure. It does not reproduce a specific applicant tracking system or predict hiring decisions.
              </div>
            </div>

            <details className="text-sm text-brand-muted">
              <summary className="cursor-pointer text-brand-text">What would raise this estimate?</summary>
              <ul className="mt-2 list-disc pl-4">
                {Object.entries({
                  keyword_score: 'Name relevant tools you have used in projects.',
                  impact_score: 'Include measurable outcomes you can verify.',
                  formatting_score: 'Use clear headings for skills, education, projects and experience.',
                  action_verbs_score: 'Start bullets with the action you performed.'
                }).filter(([key]) => analysis.ats_breakdown?.[key] < 100)
                  .sort(([a],[b]) => analysis.ats_breakdown[a] - analysis.ats_breakdown[b])
                  .map(([key, hint]) => <li key={key}>{hint}</li>)}
              </ul>
            </details>
            {/* Sub-Scores Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28]">
                <div className="text-xs text-brand-muted font-medium">Keyword Density</div>
                <div className="text-xl font-mono font-bold text-brand-text mt-1">
                  {analysis.ats_breakdown?.keyword_score == null ? '—' : `${analysis.ats_breakdown.keyword_score}%`}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28]">
                <div className="text-xs text-brand-muted font-medium">Impact Quantification</div>
                <div className="text-xl font-mono font-bold text-brand-text mt-1">
                  {analysis.ats_breakdown?.impact_score == null ? '—' : `${analysis.ats_breakdown.impact_score}%`}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28]">
                <div className="text-xs text-brand-muted font-medium">Section Formatting</div>
                <div className="text-xl font-mono font-bold text-brand-text mt-1">
                  {analysis.ats_breakdown?.formatting_score == null ? '—' : `${analysis.ats_breakdown.formatting_score}%`}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28]">
                <div className="text-xs text-brand-muted font-medium">Action Verbs Ratio</div>
                <div className="text-xl font-mono font-bold text-brand-text mt-1">
                  {analysis.ats_breakdown?.action_verbs_score == null ? '—' : `${analysis.ats_breakdown.action_verbs_score}%`}
                </div>
              </div>
            </div>
          </div>

          {/* Section Detection Checklist */}
          <div id="resume-structure" className="glass-card p-5 sm:p-6 border border-[#2C2B28] space-y-4">
            <h3 className="font-display text-lg font-bold text-brand-text">
              Document structure
            </h3>
            <p className="text-xs text-brand-muted">
              Sections detected from the document text.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              {Object.entries(analysis.sections_detected || {}).map(([key, detected]) => (
                <div
                  key={key}
                  className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                    detected
                      ? 'bg-brand-success/5 border-brand-success/30 text-brand-text'
                      : 'bg-red-500/5 border-red-500/20 text-brand-muted'
                  }`}
                >
                  <span className="capitalize">{key.replace('_', ' ')}</span>
                  {detected ? (
                    <CheckCircle2 className="w-4 h-4 text-brand-success flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Skills & Keyword Analysis */}
            <div id="resume-skills" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:col-span-2">
            {/* Extracted Skills */}
            <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-brand-text flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-success" />
                  Skills detected
                </h3>
                <span className="text-xs font-mono text-brand-cyan">
                  {analysis.skills?.length || 0} Found
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(analysis.skills || []).map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-xl text-xs font-medium bg-[#161615] border border-[#2C2B28] text-brand-text"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Missing Critical Keywords */}
            <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-brand-text flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-brand-warning" />
                  Skills to review against a role
                </h3>
                <span className="text-xs text-brand-muted font-semibold">Compare with a target role</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(analysis.missing_skills || []).map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-xl text-xs font-medium bg-brand-warning/10 border border-brand-warning/30 text-brand-warning"
                  >
                    + {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Before & After Bullet Point Rewrites */}
          <div id="resume-improvements" className="glass-card p-5 sm:p-7 border border-[#2C2B28] space-y-6 xl:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-brand-text flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-brand-purple" />
                  Resume bullet suggestions
                </h3>
                <p className="text-xs text-brand-muted mt-1">
                  Review each suggestion before use. Add only outcomes and measures you can verify.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {(analysis.bullet_rewrites || []).map((bullet, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-[#161615] border border-[#2C2B28] space-y-4"
                >
                  {/* Original */}
                  <div className="space-y-1">
                    <div className="text-[10px] uppercase font-bold text-red-400 tracking-wider flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Original Resume Bullet</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#22211F] text-xs text-brand-muted font-mono leading-relaxed border border-[#2C2B28]">
                      "{bullet.original}"
                    </div>
                  </div>

                  {/* Critique */}
                  {bullet.critique && (
                    <div className="text-xs text-brand-warning bg-brand-warning/10 p-2.5 rounded-xl border border-brand-warning/20">
                      <span className="font-bold">ATS Diagnostic: </span>
                      {bullet.critique}
                    </div>
                  )}

                  {/* Improved */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] uppercase font-bold text-brand-success tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Suggested revision</span>
                      </span>
                      <button
                        onClick={() => handleCopyBullet(bullet.improved, idx)}
                        className="inline-flex items-center gap-1 text-[11px] normal-case text-brand-cyan hover:underline"
                      >
                        {copiedIdx === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="p-3 rounded-xl bg-brand-purple/10 text-xs text-brand-text font-medium leading-relaxed border border-brand-purple/30">
                      "{bullet.improved}"
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Executive Diagnostic Summary */}
          {analysis.executive_summary && (
            <div className="glass-card p-5 sm:p-6 border border-[#2C2B28] space-y-3 xl:col-span-2">
              <h3 className="font-display text-base font-bold text-brand-text flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-brand-cyan" />
                Executive Diagnostic Summary
              </h3>
              <p className="text-xs text-brand-text leading-relaxed bg-[#161615] p-4 rounded-2xl border border-[#2C2B28]">
                {analysis.executive_summary}
              </p>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
