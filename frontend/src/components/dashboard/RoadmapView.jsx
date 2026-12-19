import { ArrowRight, Check, Circle, FileSearch, Milestone } from 'lucide-react';
import { useAnalysis } from '../../store/useAnalysis';

function formatMilestone(item, index) {
  if (typeof item === 'string') {
    const match = item.match(/^Week\s+(\d+)\s*:\s*(.*)$/i);
    return { period: match ? `WEEK ${match[1]}` : `STEP ${String(index + 1).padStart(2, '0')}`, title: match ? match[2] : item };
  }
  return { period: item.week ? `WEEK ${item.week}` : `STEP ${String(index + 1).padStart(2, '0')}`, title: item.title || item.objective || `Career activity ${index + 1}` };
}

export default function RoadmapView({ setActiveTab }) {
  const { state, dispatch } = useAnalysis();
  const roadmap = Array.isArray(state.analysis?.roadmap) ? state.analysis.roadmap : [];
  const progress = state.roadmapProgress || {};
  const completed = roadmap.reduce((count, _, index) => count + (progress[index] ? 1 : 0), 0);
  const percent = roadmap.length ? Math.round((completed / roadmap.length) * 100) : 0;

  return <div className="space-y-8" data-reveal>
    <header className="border-b border-brand-border pb-6"><p className="eyebrow">Career development</p><h2 className="mt-3 flex items-center gap-3 font-display text-2xl font-semibold"><Milestone size={22} className="text-brand-purple" />Career roadmap</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-muted">Activities are derived from the resume analysis. Mark each one as you complete it and keep the plan tied to the skills detected in your profile.</p></header>
    {roadmap.length ? <>
      <section className="grid gap-8 border-y border-brand-border py-6 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="eyebrow">Your progress</p><h3 className="mt-2 font-display text-xl font-semibold">{completed} of {roadmap.length} activities complete</h3><div className="mt-4 h-1.5 max-w-xl bg-[#2C2B28]"><div className="h-full bg-brand-success transition-[width] duration-700" style={{ width: `${percent}%` }} /></div></div><span className="font-mono text-3xl text-brand-text">{percent}<span className="text-base text-brand-muted">%</span></span></section>
      <section className="relative ml-3 border-l border-[#393732] pl-7 sm:ml-5 sm:pl-10" aria-label="Roadmap milestones">
        <div className="space-y-0">{roadmap.map((item, index) => {
          const { period, title } = formatMilestone(item, index);
          const isDone = Boolean(progress[index]);
          return <article key={`${index}-${title}`} className="relative border-b border-brand-border py-6 first:pt-1 last:border-0" data-reveal>
            <span className={`absolute -left-[2.3rem] top-7 grid h-5 w-5 place-items-center border ${isDone ? 'border-brand-success bg-brand-success text-[#111110]' : 'border-[#BEA483] bg-[#111110] text-brand-purple'} sm:-left-[3.05rem}`}>{isDone ? <Check size={12} /> : <Circle size={8} />}</span>
            <div className="grid gap-4 sm:grid-cols-[100px_1fr_auto] sm:items-start"><span className="font-mono text-[10px] tracking-[.12em] text-brand-purple">{period}</span><div><h3 className={`font-display text-base font-semibold ${isDone ? 'text-brand-muted line-through' : 'text-brand-text'}`}>{title}</h3>{Array.isArray(item?.tasks) && item.tasks.length > 0 && <ul className="mt-3 space-y-2">{item.tasks.map((task, taskIndex) => <li key={`${taskIndex}-${task}`} className="flex items-start gap-2 text-xs leading-relaxed text-brand-muted"><span className="mt-1.5 h-1 w-1 shrink-0 bg-brand-purple" />{task}</li>)}</ul>}{item?.objective && <p className="mt-2 text-xs leading-relaxed text-brand-muted">{item.objective}</p>}</div><button type="button" onClick={() => dispatch({ type: 'TOGGLE_ROADMAP_MILESTONE', payload: index })} aria-pressed={isDone} className={`min-h-9 px-3 text-xs font-semibold transition-colors ${isDone ? 'border border-brand-success/50 text-brand-success' : 'border border-brand-border text-brand-muted hover:border-brand-purple hover:text-brand-text'}`}>{isDone ? 'Completed' : 'Mark complete'}</button></div>
          </article>;
        })}</div>
      </section>
    </> : <div className="surface flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"><div><p className="font-display text-lg font-semibold">Your roadmap starts with your experience.</p><p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-muted">Analyze a resume to build a plan around the skills and development areas identified in your profile.</p></div><button type="button" onClick={() => setActiveTab?.('analyzer')} className="btn-primary min-h-10 px-4 text-xs"><FileSearch size={14} />Analyze resume<ArrowRight size={14} /></button></div>}
  </div>;
}
