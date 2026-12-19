import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnalysis } from '../store/useAnalysis';
import { uploadResume, analyzeResume } from '../services/api';
import { useDropzone } from 'react-dropzone';
import { 
  ArrowUpTrayIcon, 
  ExclamationTriangleIcon,
  SparklesIcon,
  DocumentTextIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { useGsapPageMotion } from '../hooks/useGsapPageMotion';
import AIConsentNotice from '../components/auth/AIConsentNotice';

const SAMPLE_DEMO_RESUME = `ALEX CHEN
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
AWS Certified Developer - Associate | 2023`;

export default function Upload() {
  const [uploading, setUploading] = useState(false);
  const [currentStepText, setCurrentStepText] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const pageRef = useRef(null);
  useGsapPageMotion(pageRef);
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
    if (!acceptedFiles || acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file.');
      return;
    }

    setError(null);
    setSelectedFile(file);
    setUploading(true);
    setProgress(20);
    setCurrentStepText('Uploading resume and reading text...');

    try {
      const formData = new FormData();
      formData.append('resume', file);

      setProgress(40);
      setCurrentStepText('Extracting text and document structure...');
      const uploadRes = await uploadResume(formData);

      if (!uploadRes.text) {
        throw new Error('Could not extract text from the PDF file. Please ensure it is not scanned image-only.');
      }

      await processResumeText(uploadRes.text);
    } catch (err) {
      console.error('Upload Error:', err);
      setError(err.response?.data?.error || err.message || 'Failed to process resume. Please try again.');
      setUploading(false);
      setProgress(0);
      setSelectedFile(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: uploading
  });

  const handleUseSample = async () => {
    setError(null);
    setUploading(true);
    setProgress(30);
    setCurrentStepText('Loading sample Senior Full-Stack Engineer resume...');

    try {
      await processResumeText(SAMPLE_DEMO_RESUME);
    } catch (err) {
      console.error('Sample Error:', err);
      setError(err.message || 'Failed to load sample resume.');
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div ref={pageRef} className="max-w-3xl mx-auto py-12 px-4 sm:px-6 space-y-8 animate-in fade-in duration-500">
      <AIConsentNotice />
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141713] border border-[#2C302A] text-xs font-semibold text-brand-purple">
          <SparklesIcon className="w-4 h-4 text-brand-cyan" />
          <span>AI Resume Parsing & Scoring Engine</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-brand-text tracking-tight">
          Upload Your Resume
        </h1>
        <p className="text-sm text-brand-muted max-w-lg mx-auto">
          Drop your PDF resume below. Our engine analyzes keyword density, section headers, STAR bullet formulation, and ATS readability.
        </p>
      </div>

      <div className="glass-card rounded-3xl p-6 sm:p-10 border border-[#2C302A] shadow-2xl relative">
        {uploading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-6 text-center">
            <div className="w-16 h-16 rounded-3xl bg-brand-purple/10 border border-brand-purple/30 text-brand-purple flex items-center justify-center animate-pulse">
              <ArrowPathIcon className="w-8 h-8 animate-spin" />
            </div>

            <div className="space-y-2 max-w-sm">
              <h3 className="text-base font-bold text-brand-text">
                {currentStepText || 'Processing Resume...'}
              </h3>
              <p className="text-xs text-brand-muted font-mono">
                {selectedFile ? selectedFile.name : 'Sample Senior Engineer Resume'}
              </p>
            </div>

            <div className="w-full max-w-xs bg-[#10100F] rounded-full h-2 overflow-hidden border border-[#2C302A]">
              <div 
                className="bg-gradient-to-r from-brand-purple to-brand-cyan h-full rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="text-[11px] font-mono text-brand-cyan">
              {progress}% Completed
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-3xl p-10 sm:p-14 text-center cursor-pointer transition-all ${
                isDragActive
                  ? 'border-brand-purple bg-brand-purple/10 scale-[1.01]'
                  : 'border-[#2C302A] hover:border-brand-purple/50 bg-[#10100F]/50 hover:bg-[#10100F]'
              }`}
            >
              <input {...getInputProps()} />
              <div className="w-16 h-16 rounded-2xl bg-[#141713] border border-[#2C302A] text-brand-purple flex items-center justify-center mx-auto mb-5 shadow-inner">
                <ArrowUpTrayIcon className="w-8 h-8 text-brand-cyan" />
              </div>
              <h3 className="text-base font-bold text-brand-text mb-1">
                {isDragActive ? 'Drop your resume PDF here' : 'Click to select or drag and drop your PDF'}
              </h3>
              <p className="text-xs text-brand-muted max-w-sm mx-auto">
                PDF format only. Maximum file size 5MB.
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-3">
                <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#2C302A]">
              <div className="flex items-center gap-2 text-xs text-brand-muted font-mono">
                <DocumentTextIcon className="w-4 h-4 text-brand-cyan" />
                <span>Standard single & multi-column PDFs</span>
              </div>

              <button
                type="button"
                onClick={handleUseSample}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#10100F] hover:bg-[#1C2119] text-brand-cyan text-xs font-bold border border-[#2C302A] transition-colors"
              >
                <SparklesIcon className="w-3.5 h-3.5" />
                <span>Test Drive with Sample Resume</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
