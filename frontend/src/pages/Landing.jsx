import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowRightIcon, 
  CheckCircleIcon,
  SparklesIcon,
  ChartBarIcon,
  BriefcaseIcon,
  MapIcon,
  ShieldCheckIcon,
  BoltIcon,
  DocumentMagnifyingGlassIcon,
  CommandLineIcon
} from '@heroicons/react/24/outline';
import { useAnalysis } from '../store/AnalysisContext';
import { analyzeResume } from '../services/api';
import { useState } from 'react';

const SAMPLE_RESUME_TEXT = `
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

export default function Landing() {
  const navigate = useNavigate();
  const { dispatch } = useAnalysis();
  const [demoLoading, setDemoLoading] = useState(false);

  const handleLaunchDemo = async () => {
    setDemoLoading(true);
    dispatch({ type: 'LOADING' });
    try {
      const res = await analyzeResume(SAMPLE_RESUME_TEXT);
      if (res && res.analysis) {
        dispatch({ type: 'ANALYSIS_SUCCESS', payload: res.analysis });
        navigate('/dashboard');
      } else {
        navigate('/upload');
      }
    } catch {
      navigate('/upload');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="space-y-24 py-8">
      {/* Hero Section */}
      <section className="relative text-center max-w-4xl mx-auto pt-12 pb-16 space-y-8">
        {/* Glow backdrop */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/15 dark:bg-indigo-600/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>

        {/* Announcement Badge */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full glass-pill border border-indigo-200/60 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-semibold shadow-sm hover:scale-[1.02] transition-transform">
          <SparklesIcon className="w-4 h-4 text-indigo-500" />
          <span>NamAI Copilot 2.0 • Real-Time AI Resume Intelligence</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[1.1] text-slate-900 dark:text-slate-100">
          Transform Your Resume Into <br className="hidden sm:inline" />
          <span className="gradient-text">High-Impact Tech Offers</span>
        </h1>

        {/* Subhead */}
        <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
          Instant ATS resume scoring, deep skill gap breakdown, confidence-ranked role matching, and tailored learning roadmaps powered by advanced LLMs.
        </p>

        {/* Primary Call to Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            to="/upload"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white px-8 py-4 rounded-2xl text-base font-bold shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all"
          >
            <span>Scan My Resume</span>
            <ArrowRightIcon className="w-5 h-5" />
          </Link>

          <button
            onClick={handleLaunchDemo}
            disabled={demoLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl glass-card text-slate-800 dark:text-slate-200 font-semibold text-base hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all border shadow-sm hover:-translate-y-0.5 disabled:opacity-50"
          >
            <CommandLineIcon className="w-5 h-5 text-indigo-500" />
            <span>{demoLoading ? 'Generating Demo...' : 'Explore Live Demo'}</span>
          </button>
        </div>

        {/* Trust Points */}
        <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
            <span>100% Free & Private</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
            <span>Instant PDF Extraction</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
            <span>ATS Compliance Verification</span>
          </div>
        </div>
      </section>

      {/* Visual Workflow Steps */}
      <section className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-16 space-y-3">
          <p className="text-xs uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-widest">Workflow</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100">
            How AI Career Copilot Works
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
            From raw PDF to high-converting career strategy in under 10 seconds.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: '01',
              title: 'Upload Your Resume',
              desc: 'Drag & drop your existing PDF resume. Our parser instantly extracts work history, projects, and tech keywords securely.',
              icon: DocumentMagnifyingGlassIcon,
              gradient: 'from-blue-500 to-indigo-600'
            },
            {
              step: '02',
              title: 'Deep AI Audit',
              desc: 'Our engine evaluates ATS compatibility, identifies missing technical keywords, and calculates a comprehensive quality score.',
              icon: ChartBarIcon,
              gradient: 'from-indigo-600 to-purple-600'
            },
            {
              step: '03',
              title: 'Matches & Career Chat',
              desc: 'Discover best-fit job roles ranked by confidence score, a 4-week step-by-step roadmap, and chat live with your personal AI mentor.',
              icon: SparklesIcon,
              gradient: 'from-purple-600 to-pink-600'
            }
          ].map((item, idx) => (
            <div 
              key={idx}
              className="relative p-8 rounded-3xl glass-card hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${item.gradient} flex items-center justify-center text-white shadow-md`}>
                    <item.icon className="w-6 h-6" />
                  </div>
                  <span className="text-3xl font-black text-slate-200 dark:text-slate-800">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2.5">
                  {item.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Grid */}
      <section className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-16 space-y-3">
          <p className="text-xs uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-widest">Capabilities</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100">
            Engineered For The Modern Tech Market
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Everything you need to bypass automated filters and stand out to hiring managers.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'ATS Resume Score',
              desc: 'Benchmark your resume out of 100 with clear breakdowns across content, formatting, and technical breadth.',
              icon: ChartBarIcon,
              badge: 'Automated'
            },
            {
              title: 'Skill Gap Breakdown',
              desc: 'Pinpoint exactly which modern tools, cloud platforms, or frameworks your target roles demand.',
              icon: BoltIcon,
              badge: 'Diagnostic'
            },
            {
              title: 'Job Role Matching',
              desc: 'See which tech roles (Frontend, Backend, Full Stack, DevOps, Data) align with your current toolkit.',
              icon: BriefcaseIcon,
              badge: 'Heuristic'
            },
            {
              title: '4-Week Learning Roadmap',
              desc: 'Receive a personalized, week-by-week curriculum to master your missing skills and ship production projects.',
              icon: MapIcon,
              badge: 'Actionable'
            },
            {
              title: 'Impact Bullet Rewriter',
              desc: 'Transform passive statements into high-impact STAR bullets with quantified metrics and power verbs.',
              icon: SparklesIcon,
              badge: 'AI Powered'
            },
            {
              title: 'Interactive Career Coach',
              desc: 'Ask questions about interview prep, salary expectations, tech transitions, or portfolio projects 24/7.',
              icon: ShieldCheckIcon,
              badge: 'Conversational'
            }
          ].map((feat, i) => (
            <div 
              key={i} 
              className="p-7 rounded-3xl glass-card hover:border-indigo-400/50 transition-all hover:shadow-md hover:-translate-y-1"
            >
              <div className="flex items-center justify-between mb-4">
                <feat.icon className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {feat.badge}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
                {feat.title}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive FAQ Section */}
      <section className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12 space-y-3">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Got questions? We've got answers.
          </p>
        </div>

        <div className="space-y-4">
          {[
            {
              q: 'Is my resume private and secure?',
              a: 'Yes. Uploaded PDF files are processed in-memory, temporarily extracted for analysis, and immediately deleted from disk. We do not sell or share your resume data.'
            },
            {
              q: 'How does the job matching algorithm work?',
              a: 'Our algorithm performs intelligent skill-alias normalization (recognizing that "Node" matches "Node.js" and "TS" matches "TypeScript") and evaluates both primary requirements and nice-to-have bonus skills against real market job profiles.'
            },
            {
              q: 'Can I use this without a paid API key?',
              a: 'Yes! The application includes a built-in smart heuristic engine that provides full resume scoring, role matching, and roadmaps out of the box. You can optionally connect a free Groq API key for customized LLM rewrites.'
            }
          ].map((faq, i) => (
            <div key={i} className="p-6 rounded-2xl glass-card">
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
                {faq.q}
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="container mx-auto px-4 max-w-5xl">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-10 sm:p-14 text-center text-white shadow-2xl shadow-indigo-500/20">
          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Ready to Upgrade Your Career Strategy?
            </h2>
            <p className="text-indigo-100 text-base sm:text-lg leading-relaxed">
              Join thousands of tech candidates using AI to level up their resumes and land their dream jobs.
            </p>
            <div className="pt-2">
              <Link
                to="/upload"
                className="inline-flex items-center gap-3 bg-white text-indigo-700 hover:bg-slate-50 px-8 py-4 rounded-2xl font-bold text-base shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
              >
                <span>Upload Resume Now</span>
                <ArrowRightIcon className="w-5 h-5 text-indigo-600" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
