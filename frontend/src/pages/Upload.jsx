import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnalysis } from '../store/AnalysisContext';
import { uploadResume, analyzeResume } from '../services/api';
import { useDropzone } from 'react-dropzone';
import { 
  ArrowUpTrayIcon, 
  CheckCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  DocumentTextIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { DocumentIcon } from '@heroicons/react/24/solid';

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

export default function Upload() {
  const [uploading, setUploading] = useState(false);
  const [currentStepText, setCurrentStepText] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const navigate = useNavigate();

  const { dispatch } = useAnalysis();

  const processResumeText = async (text) => {
    setCurrentStepText('Analyzing technical skills & ATS keywords...');
    setProgress(70);
    const analysisRes = await analyzeResume(text);

    if (!analysisRes || !analysisRes.analysis) {
      throw new Error('Analysis service returned an invalid response. Please try again.');
    }

    setCurrentStepText('Matching top tech roles & building roadmap...');
    setProgress(95);

    setTimeout(() => {
      dispatch({ type: 'ANALYSIS_SUCCESS', payload: analysisRes.analysis });
      setProgress(100);
      navigate('/dashboard');
    }, 400);
  };

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setSelectedFile(file);
    setError(null);
    setUploading(true);
    setProgress(20);
    setCurrentStepText('Uploading PDF and extracting text...');

    const formData = new FormData();
    formData.append('resume', file);

    try {
      dispatch({ type: 'LOADING' });

      // Step 1: Upload & extract text
      setProgress(45);
      const extractRes = await uploadResume(formData);
      
      if (!extractRes || !extractRes.text) {
        throw new Error('No readable text found in PDF. Please ensure your PDF is text-based rather than a scanned image.');
      }

      // Step 2: Analyze
      await processResumeText(extractRes.text);
    } catch (err) {
      console.error('Upload or analysis error:', err);
      const message = err.response?.data?.error || err.message || 'Failed to process resume. Please try again.';
      dispatch({ type: 'ERROR', payload: message });
      setError(message);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleUseSampleResume = async () => {
    setError(null);
    setUploading(true);
    setProgress(25);
    setCurrentStepText('Loading sample Full Stack Engineer resume...');
    dispatch({ type: 'LOADING' });

    try {
      await processResumeText(SAMPLE_DEMO_RESUME);
    } catch (err) {
      console.error('Sample demo error:', err);
      const message = err.response?.data?.error || err.message || 'Failed to analyze sample resume.';
      dispatch({ type: 'ERROR', payload: message });
      setError(message);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: uploading
  });

  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Header */}
      <div className="text-center mb-12 space-y-4">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full glass-pill border border-indigo-200/50 dark:border-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
          <SparklesIcon className="w-4 h-4 text-indigo-500" />
          <span>Step 1: Upload & Analyze</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
          Upload Your <span className="gradient-text">Resume</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
          Get an instant ATS score, detect missing keywords, match relevant roles, and build a tailored career roadmap.
        </p>
      </div>

      {/* Main Dropzone Box */}
      <div 
        {...getRootProps()} 
        className={`
          relative group glass-card border-2 border-dashed rounded-[2.5rem] p-10 sm:p-14 text-center transition-all duration-300
          ${isDragActive 
            ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 scale-[1.01]' 
            : uploading 
            ? 'border-slate-300 dark:border-slate-700 cursor-wait opacity-90'
            : 'border-slate-300/80 dark:border-slate-700 hover:border-indigo-500/80 hover:shadow-xl hover:shadow-indigo-500/5 cursor-pointer'
          }
        `}
      >
        <input {...getInputProps()} />

        {uploading ? (
          <div className="space-y-6 py-4">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center mx-auto text-white shadow-lg shadow-indigo-500/30 animate-pulse">
              <ArrowPathIcon className="w-8 h-8 animate-spin" />
            </div>
            
            <div className="space-y-2 max-w-md mx-auto">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {currentStepText || 'Processing resume...'}
              </p>
              {selectedFile && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
                </p>
              )}
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{progress}%</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <DocumentIcon className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            </div>

            <div className="space-y-1">
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isDragActive ? 'Drop your PDF here' : 'Drop your resume PDF here, or click to browse'}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Supports standard PDF files up to 5MB. Completely private & secure.
              </p>
            </div>

            <div className="pt-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-3.5 py-1.5 rounded-full border border-indigo-200/50 dark:border-indigo-800/50">
                <ArrowUpTrayIcon className="w-3.5 h-3.5" />
                Select File From Device
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Or Sample Resume Feature */}
      <div className="mt-8 text-center space-y-4">
        <div className="flex items-center justify-center gap-4 text-xs font-semibold text-slate-400 uppercase tracking-widest">
          <span className="w-16 h-px bg-slate-200 dark:bg-slate-800"></span>
          <span>Or Test Without Uploading</span>
          <span className="w-16 h-px bg-slate-200 dark:bg-slate-800"></span>
        </div>

        <button
          onClick={handleUseSampleResume}
          disabled={uploading}
          className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl glass-card text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all shadow-sm hover:-translate-y-0.5 disabled:opacity-50"
        >
          <DocumentTextIcon className="w-4 h-4 text-indigo-500" />
          <span>Load Sample Full Stack Engineer Resume</span>
        </button>
      </div>

      {/* Error alert */}
      {error && (
        <div className="mt-8 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 animate-shake">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1 text-sm">
              <p className="font-semibold text-rose-900 dark:text-rose-200">{error}</p>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">
                Tip: Ensure your PDF is text-based (not a scanned image) and unencrypted.
              </p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Security note */}
      <div className="mt-12 p-6 rounded-2xl glass-card text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircleIcon className="w-4 h-4" />
          <span>Privacy Guaranteed</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Your uploaded resume is processed in-memory and immediately discarded after analysis. No personal data is stored or shared.
        </p>
      </div>
    </div>
  );
}
