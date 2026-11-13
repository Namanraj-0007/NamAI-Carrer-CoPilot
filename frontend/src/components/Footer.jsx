import { Link } from 'react-router-dom';
import { 
  SparklesIcon,
  HeartIcon
} from '@heroicons/react/24/solid';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md mt-24">
      <div className="container mx-auto px-6 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 text-2xl font-black gradient-text">
              <SparklesIcon className="w-7 h-7 text-indigo-500" />
              <span>NamAI Career Copilot</span>
            </Link>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              AI-driven resume optimization, skill gap analysis, job matching, and real-time career guidance for modern technology professionals.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>AI Engine Active</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span>Llama 3.3 Versatile & Groq Speed</span>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm mb-4 uppercase tracking-wider">Features</h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/upload" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Resume Score & ATS Audit
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Skill Gap Detection
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Job Role Matcher
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Actionable 4-Week Roadmap
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm mb-4 uppercase tracking-wider">Resources</h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a 
                  href="https://console.groq.com" 
                  target="_blank" 
                  rel="noreferrer"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Groq Cloud API
                </a>
              </li>
              <li>
                <a 
                  href="https://github.com" 
                  target="_blank" 
                  rel="noreferrer"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  GitHub Repository
                </a>
              </li>
              <li>
                <Link to="/upload" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Sample Analysis Demo
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200/60 dark:border-slate-800/60 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} NamAI Career Copilot. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            Designed & Built with <HeartIcon className="w-4 h-4 text-rose-500 inline" /> by <strong className="text-slate-700 dark:text-slate-200 font-semibold">Namandip Raj</strong>
          </p>
        </div>
      </div>
    </footer>
  );
}
