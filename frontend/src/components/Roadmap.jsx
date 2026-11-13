import { useState } from 'react';
import { 
  AcademicCapIcon 
} from '@heroicons/react/24/solid';
import { CheckIcon } from '@heroicons/react/24/outline';

export default function Roadmap({ roadmap = [] }) {
  const safeRoadmap = Array.isArray(roadmap) ? roadmap : [];
  const [completedSteps, setCompletedSteps] = useState({});

  const toggleStep = (idx) => {
    setCompletedSteps(prev => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const completedCount = Object.values(completedSteps).filter(Boolean).length;
  const progressPercent = safeRoadmap.length > 0 
    ? Math.round((completedCount / safeRoadmap.length) * 100) 
    : 0;

  return (
    <div className="glass-card rounded-3xl p-7 sm:p-8 shadow-sm border space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/60 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/50 dark:border-emerald-800/50">
            <AcademicCapIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Personalized Learning Roadmap
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Targeted curriculum to close skill gaps and build portfolio strength
            </p>
          </div>
        </div>

        {safeRoadmap.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {completedCount} of {safeRoadmap.length} completed
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              {progressPercent}%
            </span>
          </div>
        )}
      </div>

      {safeRoadmap.length === 0 ? (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <AcademicCapIcon className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <p className="text-base font-medium text-slate-700 dark:text-slate-300">No roadmap generated</p>
          <p className="text-xs mt-1 text-slate-500">Upload your resume to receive a customized curriculum.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {safeRoadmap.map((item, index) => {
            const isCompleted = Boolean(completedSteps[index]);
            return (
              <div 
                key={index} 
                onClick={() => toggleStep(index)}
                className={`flex items-start gap-4 p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                  isCompleted 
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60 opacity-80' 
                    : 'bg-white dark:bg-slate-900/60 border-slate-200/60 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md'
                }`}
              >
                <button
                  type="button"
                  className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                    isCompleted 
                      ? 'bg-emerald-500 text-white shadow-sm' 
                      : 'border-2 border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                  }`}
                  aria-label={isCompleted ? 'Mark incomplete' : 'Mark complete'}
                >
                  {isCompleted ? <CheckIcon className="w-4 h-4 stroke-[3]" /> : (
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{index + 1}</span>
                  )}
                </button>
                <div className="flex-1">
                  <p className={`text-sm leading-relaxed ${
                    isCompleted 
                      ? 'line-through text-slate-500 dark:text-slate-400' 
                      : 'text-slate-800 dark:text-slate-200 font-medium'
                  }`}>
                    {item}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
