import { ArrowRight, BriefcaseBusiness, Milestone, Target, Upload } from 'lucide-react';
import { useAnalysis } from '../../store/useAnalysis';

import { lazy } from 'react';
const ResumeAnalyzerView = lazy(() => import('./ResumeAnalyzerView'));

const list = (value) => Array.isArray(value) ? value : [];
const stages = ['Saved', 'Applied', 'Interview', 'Offer'];
const stageOf = ({ status }) => ({ Interested: 'saved', Assessment: 'interview', Shortlisted: 'interview' })[status] || (status || 'Saved').toLowerCase();

export default function OverviewView({ setActiveTab }) {
  const { state } = useAnalysis();
  const analysis = state.analysis;
  const skills = list(analysis?.skills);
  const gaps = list(analysis?.missing_skills);
  const roles = list(analysis?.recommended_roles).filter(Boolean);
  const roadmap = list(analysis?.roadmap);
  const progress = state.roadmapProgress || {};
  const completed = roadmap.filter((_, i) => progress[i]).length;
  const nextStep = roadmap.find((step, index) => !progress[index]);
  const applications = list(state.applications);
  const oldest = [...applications].sort((a, b) => new Date(a.appliedDate || a.createdAt || 0) - new Date(b.appliedDate || b.createdAt || 0))[0];
  let action = { title: 'Upload your resume', detail: 'Start with a resume review to find skills and next steps.', label: 'Upload resume', tab: 'analyzer', icon: Upload };
  if (analysis && gaps.length) action = { title: 'Close your top skill gap', detail: `Compare your experience with ${gaps[0]} and choose a practical next step.`, label: 'Review skill gaps', tab: 'skill-gap', icon: Target };
  else if (analysis && roadmap.length && !completed) action = { title: 'Start step 1 of your roadmap', detail: `Begin with ${(typeof roadmap[0] === 'string' && roadmap[0]) || roadmap[0]?.title || roadmap[0]?.name || 'your first milestone'}.`, label: 'Open roadmap', tab: 'roadmap', icon: Milestone };
  else if (analysis && !applications.length) action = { title: 'Add your first application', detail: 'Keep your job search organized in one place.', label: 'Open tracker', tab: 'tracker', icon: BriefcaseBusiness };
  else if (analysis && applications.length) action = { title: 'Follow up on your oldest application', detail: oldest?.company || oldest?.role || 'Review its current status and decide on a follow-up.', label: 'Review applications', tab: 'tracker', icon: BriefcaseBusiness };
  const breakdown = analysis?.ats_breakdown || {};
  const subscores = [['Keywords', breakdown.keyword_score], ['Impact', breakdown.impact_score], ['Structure', breakdown.formatting_score], ['Action verbs', breakdown.action_verbs_score]];
  const activity = [
    ...applications.map(app => ({ label: app.company, detail: app.status, tab: 'tracker', date: app.statusChangedAt || app.updatedAt || app.appliedDate })),
    ...(analysis ? [{ date: analysis.analyzedAt, label: 'Resume analysis available', detail: `${skills.length} skills detected`, tab: 'analyzer' }] : []),
    ...list(state.savedJobMatches).map(item => ({label:'Comparison saved', detail:item.jobTitle || item.company, tab:'matcher', date:item.savedAt || item.date})),
    ...list(state.coverLetters).map(item => ({label:'Letter saved', detail:item.company || item.jobTitle, tab:'cover-letter', date:item.savedAt || item.date})),
    ...list(state.interviewHistory).map(item => ({label:'Interview practice', detail:item.role, tab:'interview', date:item.savedAt || item.date})),
  ].sort((a,b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0)).slice(0, 5);
  const score = Number.isFinite(analysis?.resume_score) ? Math.max(0, Math.min(100, analysis.resume_score)) : null;
  const circumference = 2 * Math.PI * 34;
  const pipeline = stages.map((stage) => [stage, applications.filter((app) => stageOf(app) === stage.toLowerCase()).length]);
  const milestoneName = (typeof nextStep === 'string' && nextStep) || nextStep?.objective || nextStep?.title || nextStep?.name || 'All milestones complete';
  const ActionIcon = action.icon;

  return <div className="overview-workspace">
    <section className="overview-welcome"><div><p className="eyebrow">Overview</p><h2>Good to see you, {analysis?.candidate_name || state.userProfile?.fullName || 'there'}.</h2><p>{analysis ? `${analysis.domain || 'Career profile'} · ${analysis.experience_level || 'Experience level not detected'}` : 'Your career workspace is ready.'}</p></div></section>
    <section className="overview-next"><div><p className="eyebrow">Next best step</p><h3>{action.title}</h3><p>{action.detail}</p></div><button type="button" className="workspace-primary" onClick={() => setActiveTab(action.tab)}><ActionIcon size={16} />{action.label}<ArrowRight size={15} /></button></section>
    {!analysis && <ResumeAnalyzerView compact setActiveTab={setActiveTab} />}
    <section className="overview-tiles" aria-label="Career progress">
      <button type="button" className="overview-tile" onClick={() => setActiveTab('analyzer')}><span className="overview-tile-title">Resume score</span><div className="overview-score"><svg viewBox="0 0 80 80" role="img" aria-label={`Local heuristic score ${score ?? 'unavailable'} out of 100`}><circle cx="40" cy="40" r="34"/><circle className="overview-ring-value" cx="40" cy="40" r="34" style={{ strokeDasharray: `${circumference * score / 100} ${circumference}` }}/><text x="40" y="44">{score ?? '—'}</text></svg><div className="overview-subscores">{subscores.map(([label, value]) => <div key={label}><span>{label}</span><i><b style={{ width: `${Math.max(0, Math.min(100, Number(value) || 0))}%` }}/></i></div>)}</div></div><small>Local heuristic · not an ATS result</small></button>
      <button type="button" className="overview-tile" onClick={() => setActiveTab('roadmap')}><span className="overview-tile-title">Roadmap</span><strong className="overview-tile-number">{completed}<small> / {roadmap.length} steps</small></strong><div className="overview-progress"><i style={{ width: `${roadmap.length ? completed / roadmap.length * 100 : 0}%` }}/></div><p>Next milestone: {roadmap.length ? milestoneName : 'Create your first plan'}</p></button>
      <button type="button" className="overview-tile" onClick={() => setActiveTab('tracker')}><span className="overview-tile-title">Application pipeline</span><div className="overview-pipeline">{pipeline.map(([stage, count]) => <span key={stage}><b>{count}</b><small>{stage}</small></span>)}</div><p>Track every opportunity in one place</p></button>
    </section>
    <div className="overview-columns"><section className="overview-section"><header><div><p className="eyebrow">Skills</p><h3>Found and missing</h3></div></header><h4>Found in your resume</h4><div className="overview-chips">{skills.length ? skills.slice(0, 12).map((skill) => <span className="is-found" key={skill}>{skill}</span>) : <small>Analyze a resume to find skills.</small>}</div><h4 className="overview-subheading">Missing or to develop</h4><div className="overview-chips">{gaps.length ? gaps.slice(0, 12).map((skill) => <span className="is-missing" key={skill}>{skill}</span>) : <small>No skill gaps listed.</small>}</div></section>
      <section className="overview-section"><header><div><p className="eyebrow">Career directions</p><h3>Roles to explore</h3></div></header><div className="overview-roles">{roles.length ? roles.slice(0, 5).map((role) => { const label = typeof role === 'string' ? role : role.role || role.title || role.name || 'Suggested role'; const match = typeof role === 'object' ? role.match ?? role.match_percent : list(analysis?.jobMatches).find(item => item.role === label || item.name === label)?.match; return <div key={label}><span>{label}</span><strong>{match == null ? '' : `${match}%`}</strong></div>; }) : <p>{analysis ? 'No role recommendations were returned.' : 'Role directions appear after resume analysis.'}</p>}</div></section></div>
    <section className="overview-activity"><header><div><p className="eyebrow">Recent activity</p><h3>Workspace history</h3></div></header>{activity.length ? <div>{activity.map((item,i) => <button type="button" key={i} onClick={() => setActiveTab(item.tab)}><span>{item.label}</span><small>{item.detail}</small><ArrowRight size={14}/></button>)}</div> : <p>Your resume and career work will appear here as you use the workspace.</p>}</section>
  </div>;
}
