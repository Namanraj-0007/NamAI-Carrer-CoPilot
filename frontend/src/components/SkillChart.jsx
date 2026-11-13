import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartPieIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function SkillChart({ extractedSkills = [], missingSkills = [] }) {
  const safeExtracted = Array.isArray(extractedSkills) ? extractedSkills : [];
  const safeMissing = Array.isArray(missingSkills) ? missingSkills : [];

  const data = [
    { name: 'Validated Skills', value: safeExtracted.length, color: '#10b981' },
    { name: 'Target Skill Gaps', value: safeMissing.length, color: '#f59e0b' },
  ];

  const total = safeExtracted.length + safeMissing.length;

  return (
    <div className="glass-card rounded-3xl p-7 sm:p-8 shadow-sm border space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/60 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200/50 dark:border-teal-800/50">
            <ChartPieIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Skills Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ratio of verified skills against target industry requirements
            </p>
          </div>
        </div>

        {total > 0 && (
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {total} Total Analyzed
          </span>
        )}
      </div>

      {total > 0 ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="w-full sm:w-1/2 h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={data} 
                  cx="50%" 
                  cy="50%" 
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(val, name) => [`${val} skills`, name]}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    color: '#0f172a',
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="w-full sm:w-1/2 space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircleIcon className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Skills Detected</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Matched on your resume</p>
                </div>
              </div>
              <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                {safeExtracted.length}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ExclamationTriangleIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">Recommended Gaps</p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">High-demand additions</p>
                </div>
              </div>
              <span className="text-2xl font-black text-amber-700 dark:text-amber-300">
                {safeMissing.length}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <ChartPieIcon className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <p className="text-base font-semibold text-slate-700 dark:text-slate-300">No skills analyzed yet</p>
          <p className="text-xs mt-1 text-slate-500">Upload your resume to see your skill overview.</p>
        </div>
      )}
    </div>
  );
}
