import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import {
  Compass,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Code2,
  Sparkles,
  ChevronRight
} from 'lucide-react';

const ROLE_BENCHMARKS = {
  'Frontend Developer': {
    required: ['react', 'typescript', 'javascript', 'html', 'css', 'tailwind', 'responsive'],
    medium: ['next.js', 'state management', 'testing', 'vite'],
    low: ['graphql', 'web performance', 'storybook'],
    projects: [
      { name: 'Accessible Multi-Tenant Design System', focus: 'Tokens, ARIA, keyboard navigation, bundle optimization' },
      { name: 'Real-Time Financial Dashboard', focus: 'WebSockets, optimistic updates, Chart.js/Recharts' }
    ]
  },
  'Backend Developer': {
    required: ['node.js', 'express', 'postgresql', 'sql', 'rest api', 'database design'],
    medium: ['redis', 'docker', 'authentication', 'microservices'],
    low: ['kubernetes', 'kafka', 'message queues'],
    projects: [
      { name: 'High-Throughput Distributed Rate Limiter', focus: 'Redis token-bucket, Express middleware, latency benchmarks' },
      { name: 'Event-Driven Order Processing System', focus: 'PostgreSQL transactions, idempotent webhooks, worker queues' }
    ]
  },
  'Full Stack Developer': {
    required: ['react', 'node.js', 'typescript', 'sql', 'rest api', 'git'],
    medium: ['docker', 'postgresql', 'redis', 'tailwind', 'ci/cd'],
    low: ['aws', 'kubernetes', 'graphql', 'system design'],
    projects: [
      { name: 'SaaS Collaboration Workspace with AI', focus: 'Next.js App Router, PostgreSQL, streaming LLM completions' },
      { name: 'Automated CI/CD Deployed E-Commerce API', focus: 'Docker compose, GitHub Actions, Stripe webhook integration' }
    ]
  },
  'Software Engineer': {
    required: ['data structures', 'algorithms', 'system design', 'git', 'sql', 'testing'],
    medium: ['concurrency', 'docker', 'ci/cd', 'design patterns'],
    low: ['distributed systems', 'cloud architecture'],
    projects: [
      { name: 'Custom In-Memory Key-Value Store', focus: 'TCP server, LRU eviction policy, write-ahead logging' },
      { name: 'Concurrent Crawler & Search Indexer', focus: 'Worker pools, rate limiting, inverted index generation' }
    ]
  },
  'AI Engineer': {
    required: ['python', 'machine learning', 'pytorch', 'vector databases', 'rest api'],
    medium: ['fastapi', 'docker', 'rag architecture', 'langchain / llamaindex'],
    low: ['fine-tuning', 'onnx', 'model quantization'],
    projects: [
      { name: 'RAG Knowledge Base over Legal Documents', focus: 'Embeddings, Pinecone / pgvector, reranking, hybrid search' },
      { name: 'Real-Time Multi-Modal Audio Assistant', focus: 'FastAPI, streaming WebSockets, whisper transcription' }
    ]
  },
  'GenAI Developer': {
    required: ['python', 'llm apis', 'prompt engineering', 'vector search', 'embeddings'],
    medium: ['groq api', 'langchain', 'function calling', 'agentic workflows'],
    low: ['evals / ragas', 'guardrails', 'semantic routing'],
    projects: [
      { name: 'Autonomous Software Testing Agent', focus: 'Tool calling, error reflection loops, sandboxed execution' },
      { name: 'Context-Aware Enterprise Copilot', focus: 'pgvector semantic search, token optimization, session caching' }
    ]
  },
  'Data Analyst': {
    required: ['sql', 'python', 'excel', 'data visualization', 'statistics'],
    medium: ['pandas', 'tableau / power bi', 'data modeling', 'a/b testing'],
    low: ['bigquery', 'snowflake', 'dbt'],
    projects: [
      { name: 'Customer Churn & Retention Analysis', focus: 'Cohort analysis, SQL window functions, predictive regression' },
      { name: 'Executive Revenue & Unit Economics Dashboard', focus: 'Interactive Streamlit, automated anomaly detection' }
    ]
  }
};

export default function SkillGapView({ setActiveTab }) {
  const { state } = useAnalysis();
  const analysis = state.analysis;
  const userSkills = (analysis?.skills || []).map(s => String(s).toLowerCase().trim());

  const [selectedRole, setSelectedRole] = useState(
    analysis?.domain && ROLE_BENCHMARKS[analysis.domain]
      ? analysis.domain
      : 'Software Engineer'
  );

  const benchmark = ROLE_BENCHMARKS[selectedRole] || ROLE_BENCHMARKS['Full Stack Developer'];

  const checkMatch = (skill) => {
    return userSkills.some(us => us.includes(skill) || skill.includes(us));
  };

  const highGaps = benchmark.required.filter(s => !checkMatch(s));
  const mediumGaps = benchmark.medium.filter(s => !checkMatch(s));
  const lowGaps = benchmark.low.filter(s => !checkMatch(s));
  const totalBench = [...benchmark.required, ...benchmark.medium, ...benchmark.low];
  const totalMatched = totalBench.filter(s => checkMatch(s)).length;
  const matchPct = Math.round((totalMatched / totalBench.length) * 100);

  if (!analysis) return <div className="space-y-5"><div className="border-b border-brand-border pb-6"><p className="eyebrow">Skills and role alignment</p><h2 className="mt-3 font-display text-2xl font-semibold">Skill gap analysis</h2><p className="mt-2 text-sm text-brand-muted">Analyze a resume first to compare detected skills with a role profile.</p></div><div className="surface p-6"><p className="text-sm leading-relaxed text-brand-muted">The role profiles in this workspace are illustrative skill lists. They are not live market benchmarks, hiring requirements, or a guarantee of screening outcomes.</p><button type="button" onClick={() => setActiveTab?.('analyzer')} className="btn-primary mt-5 min-h-10 px-4 text-xs">Review your resume</button></div></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="border-b border-[#2C2B28] pb-6">
        <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
          <Compass className="w-6 h-6 text-brand-purple" />
          Skill gap analysis
        </h2>
        <p className="text-xs text-brand-muted mt-1">
          Compare detected resume skills with an illustrative role profile. This comparison is not a live market benchmark.
        </p>
      </div>

      {/* Role Selector Pills */}
      <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-3">
        <span className="text-xs font-bold text-brand-text uppercase tracking-wider">
          Select Target Career Role:
        </span>
        <div className="flex flex-wrap gap-2">
          {Object.keys(ROLE_BENCHMARKS).map((role) => (
            <button
              key={role}
              onClick={() => setSelectedRole(role)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                selectedRole === role
                  ? 'bg-brand-purple text-[#111110] border-brand-purple shadow-md shadow-brand-purple/20'
                  : 'bg-[#161615] text-brand-muted border-[#2C2B28] hover:text-brand-text'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Match Overview Score Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-purple">
            Target Alignment
          </span>
          <h3 className="text-xl font-extrabold text-brand-text">
            {selectedRole} Competency Index
          </h3>
          <p className="text-xs text-brand-muted max-w-md">
            {totalMatched} of {totalBench.length} example skills appear in your resume. Review this list against a real job description.
          </p>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-center bg-[#161615] px-6 py-3.5 rounded-2xl border border-[#2C2B28]">
            <div className="text-[10px] uppercase font-bold text-brand-muted">Readiness Match</div>
            <div className="text-3xl font-mono font-black text-brand-cyan mt-0.5">
              {matchPct}%
            </div>
          </div>

          <button
            onClick={() => setActiveTab && setActiveTab('roadmap')}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-lg shadow-brand-purple/20 transition-all"
          >
            <span>View Roadmap</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Priority Skill Gaps Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* High Priority */}
        <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-400 flex items-center gap-1.5 uppercase">
              <Flame className="w-4 h-4" />
              High Priority Blockers
            </span>
            <span className="text-xs font-mono text-red-400 font-bold">{highGaps.length}</span>
          </div>
          <p className="text-[11px] text-brand-muted">
            Priority examples in this illustrative profile. Compare them with a specific job description.
          </p>
          <div className="space-y-2 pt-1">
            {highGaps.length === 0 ? (
              <div className="text-xs text-brand-success flex items-center gap-1.5 p-3 rounded-xl bg-brand-success/5 border border-brand-success/20">
                <CheckCircle2 className="w-4 h-4" />
                <span>All core requirements satisfied!</span>
              </div>
            ) : (
              highGaps.map((skill, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#161615] border border-red-500/20 text-xs text-brand-text font-medium flex items-center justify-between">
                  <span>+ {skill}</span>
                  <span className="text-[10px] text-red-400 font-bold font-mono">REVIEW</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Medium Priority */}
        <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-warning flex items-center gap-1.5 uppercase">
              <AlertTriangle className="w-4 h-4" />
              Medium Differentiators
            </span>
            <span className="text-xs font-mono text-brand-warning font-bold">{mediumGaps.length}</span>
          </div>
          <p className="text-[11px] text-brand-muted">
            Additional examples from the selected role profile.
          </p>
          <div className="space-y-2 pt-1">
            {mediumGaps.length === 0 ? (
              <div className="text-xs text-brand-success flex items-center gap-1.5 p-3 rounded-xl bg-brand-success/5 border border-brand-success/20">
                <CheckCircle2 className="w-4 h-4" />
                <span>Solid coverage on key differentiators.</span>
              </div>
            ) : (
              mediumGaps.map((skill, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#161615] border border-brand-warning/20 text-xs text-brand-text font-medium flex items-center justify-between">
                  <span>+ {skill}</span>
                  <span className="text-[10px] text-brand-warning font-bold font-mono">MEDIUM</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Priority / Nice to Have */}
        <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-cyan flex items-center gap-1.5 uppercase">
              <Sparkles className="w-4 h-4" />
              Advanced / Supplementary
            </span>
            <span className="text-xs font-mono text-brand-cyan font-bold">{lowGaps.length}</span>
          </div>
          <p className="text-[11px] text-brand-muted">
            Specialized tooling that demonstrates leadership and architecture depth.
          </p>
          <div className="space-y-2 pt-1">
            {lowGaps.map((skill, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28] text-xs text-brand-text font-medium flex items-center justify-between">
                <span>+ {skill}</span>
                <span className="text-[10px] text-brand-subtle font-mono">BONUS</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Portfolio Projects to Bridge the Gap */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-brand-text flex items-center gap-2">
              <Code2 className="w-5 h-5 text-brand-cyan" />
              Example project ideas for {selectedRole}
            </h3>
            <p className="text-xs text-brand-muted mt-0.5">
              Use these as optional prompts and adapt them to your interests and actual goals.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {benchmark.projects.map((proj, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-[#161615] border border-[#2C2B28] space-y-2.5 hover:border-brand-purple/30 transition-colors"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-brand-text">
                  {proj.name}
                </h4>
                <span className="text-[10px] font-mono font-bold text-brand-purple px-2 py-0.5 rounded bg-brand-purple/10">
                  PROJECT {idx + 1}
                </span>
              </div>
              <p className="text-xs text-brand-muted leading-relaxed">
                <span className="text-brand-cyan font-medium">Core Focus: </span>
                {proj.focus}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
