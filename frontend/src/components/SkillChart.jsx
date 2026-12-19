import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartPieIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function SkillChart({ extractedSkills = [], missingSkills = [] }) {
  const safeExtracted = Array.isArray(extractedSkills) ? extractedSkills : [];
  const safeMissing = Array.isArray(missingSkills) ? missingSkills : [];

  const data = [
    { name: 'Validated Skills', value: safeExtracted.length, color: '#75F0C1' },
    { name: 'Target Skill Gaps', value: safeMissing.length, color: '#FF9D71' },
  ];

  const total = safeExtracted.length + safeMissing.length;

  return (
    <div className="glass-card rounded-3xl p-7 sm:p-8 shadow-sm border space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/60 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#75F0C1]/10 text-[#75F0C1] flex items-center justify-center border border-[#75F0C1]/20">
            <ChartPieIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-brand-text">
              Skills Breakdown
            </h3>
            <p className="text-xs text-brand-muted">
              Ratio of verified skills against target industry requirements
            </p>
          </div>
        </div>

        {total > 0 && (
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#1C2119] text-brand-muted">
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
                    backgroundColor: '#141713',
                    borderRadius: '12px',
                    border: '1px solid #2C302A',
                    color: '#F3F1EC',
                    boxShadow: '0 14px 28px rgba(0,0,0,0.35)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="w-full sm:w-1/2 space-y-4">
            <div className="p-4 rounded-2xl bg-[#75F0C1]/[.08] border border-[#75F0C1]/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircleIcon className="w-5 h-5 text-[#75F0C1] flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-brand-text">Skills Detected</p>
                  <p className="text-[11px] text-brand-muted">Matched on your resume</p>
                </div>
              </div>
              <span className="text-2xl font-black text-[#75F0C1]">
                {safeExtracted.length}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#FF9D71]/[.08] border border-[#FF9D71]/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ExclamationTriangleIcon className="w-5 h-5 text-[#FF9D71] flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-brand-text">Recommended Gaps</p>
                  <p className="text-[11px] text-brand-muted">High-demand additions</p>
                </div>
              </div>
              <span className="text-2xl font-black text-[#FF9D71]">
                {safeMissing.length}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-brand-muted border border-dashed border-brand-border rounded-2xl">
          <ChartPieIcon className="w-12 h-12 mx-auto mb-3 text-brand-subtle" />
          <p className="text-base font-semibold text-brand-text">No skills analyzed yet</p>
          <p className="text-xs mt-1 text-brand-muted">Upload your resume to see your skill overview.</p>
        </div>
      )}
    </div>
  );
}
