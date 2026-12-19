import { ArrowRight, BriefcaseBusiness, FileSearch, MessageSquareText, Milestone, Target } from 'lucide-react';
import { useAnalysis } from '../../store/useAnalysis';

const asList = (value) => Array.isArray(value) ? value : [];

export default function OverviewView({ setActiveTab, openCopilot }) {
  const { state } = useAnalysis();
  const analysis = state.analysis;
  const profile = state.userProfile || {};
  const name = analysis?.candidate_name || profile.fullName || 'there';
  const skills = asList(analysis?.skills);
  const gaps = asList(analysis?.missing_skills);
  const roles = asList(analysis?.recommended_roles);
  const roadmap = asList(analysis?.roadmap);
  const completed = Object.values(state.roadmapProgress || {}).filter(Boolean).length;
  const score = analysis?.resume_score;
  const breakdown = analysis?.ats_breakdown || {};
  const stats = [
    ['Resume estimate', score == null ? '—' : `${score}/100`],
    ['Skills found', analysis ? skills.length : '—'],
    ['Roadmap', roadmap.length ? `${completed}/${roadmap.length}` : '—'],
    ['Applications', asList(state.applications).length],
  ];
  const activity = [
    ...(analysis ? [{ label: 'Resume analysis available', detail: `${analysis.candidate_name || 'Resume'} · ${skills.length} skills detected`, tab: 'analyzer' }] : []),
    ...(asList(state.savedJobMatches).length ? [{ label: 'Job comparisons saved', detail: `${state.savedJobMatches.length} saved comparison${state.savedJobMatches.length === 1 ? '' : 's'}`, tab: 'matcher' }] : []),
    ...(asList(state.coverLetters).length ? [{ label: 'Cover letters saved', detail: `${state.coverLetters.length} saved draft${state.coverLetters.length === 1 ? '' : 's'}`, tab: 'cover-letter' }] : []),
    ...(asList(state.interviewHistory).length ? [{ label: 'Interview practice completed', detail: `${state.interviewHistory.length} saved session${state.interviewHistory.length === 1 ? '' : 's'}`, tab: 'interview' }] : []),
  ];

  return <div className="overview-workspace">
    <section className="overview-welcome">
      <div><p className="eyebrow">Overview</p><h2>Good to see you, {name}.</h2><p>{analysis ? `${analysis.domain || 'Career profile'} · ${analysis.experience_level || 'Experience level not detected'}` : 'Your career workspace is ready.'}</p></div>
      <div className="overview-actions">
        <button type="button" onClick={() => openCopilot?.()} className="workspace-action"><MessageSquareText size={15} />Ask Copilot</button>
        <button type="button" onClick={() => setActiveTab('analyzer')} className="workspace-primary"><FileSearch size={15} />{analysis ? 'Resume intelligence' : 'Analyze resume'}</button>
      </div>
    </section>

    <section aria-label="Career workspace summary" className="overview-stats">
      {stats.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </section>

    <div className="overview-columns">
      <section className="overview-section resume-summary">
        <header><div><p className="eyebrow">Resume intelligence</p><h3>{analysis ? 'Latest resume analysis' : 'Start with your resume'}</h3></div><button type="button" onClick={() => setActiveTab('analyzer')} className="workspace-text-action">{analysis ? 'Open analysis' : 'Upload resume'}<ArrowRight size={14} /></button></header>
        {analysis ? <>
          <div className="resume-score-line"><strong>{score == null ? '—' : score}</strong><span><b>Compatibility estimate</b><small>Local heuristic · not an ATS result</small></span></div>
          <div className="score-rows">{[['Keywords', breakdown.keyword_score], ['Impact evidence', breakdown.impact_score], ['Structure', breakdown.formatting_score], ['Action language', breakdown.action_verbs_score]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value == null ? '—' : `${value}%`}</strong></div>)}</div>
          <div className="overview-skill-block"><div><h4>Skills detected</h4><button type="button" onClick={() => setActiveTab('analyzer')}>View all</button></div><div className="overview-skill-list">{skills.slice(0, 8).map((skill) => <span key={skill}>{skill}</span>)}{skills.length === 0 && <small>No skills detected in this resume.</small>}</div></div>
          {gaps.length > 0 && <div className="overview-gap-block"><h4>Areas to compare against a role</h4><p>{gaps.slice(0, 5).join(' · ')}</p></div>}
        </> : <div className="overview-empty"><p>Upload a PDF or paste resume text to see skills, structure, and recommendations here.</p><button type="button" onClick={() => setActiveTab('analyzer')}>Open resume intelligence<ArrowRight size={14} /></button></div>}
      </section>

      <section className="overview-section career-focus">
        <header><div><p className="eyebrow">Career workspace</p><h3>Continue your work</h3></div></header>
        <div className="overview-links">
          <button type="button" onClick={() => setActiveTab('matcher')}><Target size={16} /><span><b>Compare a job description</b><small>Find supported skills and gaps for a role.</small></span><ArrowRight size={14} /></button>
          <button type="button" onClick={() => setActiveTab('roadmap')}><Milestone size={16} /><span><b>Career roadmap</b><small>{roadmap.length ? `${completed} of ${roadmap.length} milestones complete` : 'Build a plan from your profile.'}</small></span><ArrowRight size={14} /></button>
          <button type="button" onClick={() => setActiveTab('interview')}><BriefcaseBusiness size={16} /><span><b>Interview preparation</b><small>Practice role-specific questions.</small></span><ArrowRight size={14} /></button>
        </div>
        <div className="role-directions"><h4>Role directions</h4>{roles.length ? roles.slice(0, 4).map((role) => <div key={role}><span>{role}</span><span>From resume analysis</span></div>) : <p>{analysis ? 'No role recommendations were returned.' : 'Role recommendations appear after resume analysis.'}</p>}</div>
      </section>
    </div>

    <section className="overview-activity">
      <header><div><p className="eyebrow">Recent activity</p><h3>Workspace history</h3></div><button type="button" onClick={() => setActiveTab('saved-analyses')} className="workspace-text-action">Saved analyses<ArrowRight size={14} /></button></header>
      {activity.length ? <div>{activity.map((item) => <button type="button" key={item.label} onClick={() => setActiveTab(item.tab)}><span>{item.label}</span><small>{item.detail}</small><ArrowRight size={14} /></button>)}</div> : <p>Your resume and career work will appear here as you use the workspace.</p>}
    </section>
  </div>;
}
