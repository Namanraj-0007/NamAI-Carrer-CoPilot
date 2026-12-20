import { useState } from 'react';
import { BookOpenCheck, ListChecks } from 'lucide-react';
import SkillGapView from './SkillGapView';
import RoadmapView from './RoadmapView';

export default function CareerDevelopmentView({ setActiveTab, initialSection = 'skills' }) {
  const [section, setSection] = useState(initialSection);

  return <div className="space-y-6" data-reveal>
    <header className="flex flex-col gap-5 border-b border-brand-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="eyebrow">Career development</p><h2 className="mt-2 font-display text-2xl font-semibold">Skills and plan</h2></div>
      <div className="flex border border-brand-border bg-[#191918] p-1" role="tablist" aria-label="Career development sections">
        <button type="button" role="tab" aria-selected={section === 'skills'} onClick={() => setSection('skills')} className={`inline-flex min-h-9 items-center gap-2 px-3 text-xs ${section === 'skills' ? 'bg-[#272623] text-brand-purple' : 'text-brand-muted hover:text-brand-text'}`}><ListChecks size={14} />Skills</button>
        <button type="button" role="tab" aria-selected={section === 'roadmap'} onClick={() => setSection('roadmap')} className={`inline-flex min-h-9 items-center gap-2 px-3 text-xs ${section === 'roadmap' ? 'bg-[#272623] text-brand-purple' : 'text-brand-muted hover:text-brand-text'}`}><BookOpenCheck size={14} />Roadmap</button>
      </div>
    </header>
    {section === 'skills' ? <SkillGapView setActiveTab={(tab) => tab === 'roadmap' ? setSection('roadmap') : setActiveTab?.(tab)} /> : <RoadmapView setActiveTab={setActiveTab} />}
  </div>;
}
