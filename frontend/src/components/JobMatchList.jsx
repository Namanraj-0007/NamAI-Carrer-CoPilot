import { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  ResponsiveContainer, 
  Tooltip 
} from 'recharts';
import { 
  BriefcaseIcon,
  Squares2X2Icon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

const CustomBar = (props) => {
  const { x, y, width, height, fill } = props;
  const barHeight = Math.max(height, 8);
  const matchScore = props.payload?.match || 0;

  return (
    <g>
      <rect 
        x={x} 
        y={y} 
        width={width} 
        height={barHeight} 
        fill={fill}
        rx={6}
        className="drop-shadow-sm"
      />
      {width > 24 && (
        <text
          x={x + width - 8}
          y={y + barHeight / 2 + 4}
          textAnchor="end"
          fill="#ffffff"
          fontSize="11"
          fontWeight="bold"
        >
          {matchScore}%
        </text>
      )}
    </g>
  );
};

export default function JobMatchList({ matches = [] }) {
  const [viewMode, setViewMode] = useState('chart'); // 'chart' or 'cards'
  const safeMatches = Array.isArray(matches) ? matches : [];
  const yDataKey = safeMatches[0]?.name ? 'name' : 'role';

  const getScoreBadgeColor = (score) => {
    if (score >= 75) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50';
    if (score >= 50) return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50';
    return 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800/50';
  };

  return (
    <div className="glass-card rounded-3xl p-7 sm:p-8 shadow-sm border space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/60 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200/50 dark:border-indigo-800/50">
            <BriefcaseIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Target Job Role Matches
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Confidence scores based on your technical skills & industry requirements
            </p>
          </div>
        </div>

        {safeMatches.length > 0 && (
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl self-start sm:self-auto border border-slate-200/50 dark:border-slate-700/50">
            <button
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'chart' 
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm' 
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <ChartBarIcon className="w-4 h-4" />
              <span>Chart</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'cards' 
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm' 
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Squares2X2Icon className="w-4 h-4" />
              <span>Cards</span>
            </button>
          </div>
        )}
      </div>

      {safeMatches.length === 0 ? (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <BriefcaseIcon className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <p className="text-base font-semibold text-slate-700 dark:text-slate-300">No job matches found yet</p>
          <p className="text-xs mt-1 text-slate-500 max-w-sm mx-auto">
            Upload your resume to discover matching job profiles from our database.
          </p>
        </div>
      ) : viewMode === 'chart' ? (
        <div className="w-full">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={safeMatches} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis 
                dataKey={yDataKey} 
                type="category" 
                width={130}
                tick={{ fontSize: 13, fontWeight: 600, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip 
                formatter={(value) => [`${value}% Match`, 'Confidence']}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                }}
              />
              <Bar 
                dataKey="match" 
                fill="#6366f1" 
                maxBarSize={28}
                shape={<CustomBar />}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {safeMatches.map((role, i) => (
            <div 
              key={i}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {role.name || role.role}
                </h4>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getScoreBadgeColor(role.match)}`}>
                  {role.match}% Match
                </span>
              </div>

              {role.required_skills && role.required_skills.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Required Skills:</p>
                  <div className="flex flex-wrap gap-1">
                    {role.required_skills.slice(0, 5).map((sk, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
