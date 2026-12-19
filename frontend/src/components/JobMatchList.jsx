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
    if (score >= 75) return 'bg-[#75F0C1]/10 text-[#75F0C1] border-[#75F0C1]/25';
    if (score >= 50) return 'bg-[#B8A1FF]/10 text-[#B8A1FF] border-[#B8A1FF]/25';
    return 'bg-[#FF9D71]/10 text-[#FF9D71] border-[#FF9D71]/25';
  };

  return (
    <div className="glass-card rounded-3xl p-7 sm:p-8 shadow-sm border space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#B8A1FF]/10 text-[#B8A1FF] flex items-center justify-center border border-[#B8A1FF]/20">
            <BriefcaseIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-brand-text">
              Target Job Role Matches
            </h3>
            <p className="text-xs text-brand-muted">
              Confidence scores based on your technical skills & industry requirements
            </p>
          </div>
        </div>

        {safeMatches.length > 0 && (
          <div className="flex items-center gap-1 bg-[#111310] p-1 rounded-2xl self-start sm:self-auto border border-brand-border">
            <button
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'chart' 
                  ? 'bg-[#1C2119] text-[#C6F36B] shadow-sm' 
                  : 'text-brand-muted hover:text-brand-text'
              }`}
            >
              <ChartBarIcon className="w-4 h-4" />
              <span>Chart</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'cards' 
                  ? 'bg-[#1C2119] text-[#C6F36B] shadow-sm' 
                  : 'text-brand-muted hover:text-brand-text'
              }`}
            >
              <Squares2X2Icon className="w-4 h-4" />
              <span>Cards</span>
            </button>
          </div>
        )}
      </div>

      {safeMatches.length === 0 ? (
        <div className="text-center py-12 text-brand-muted border border-dashed border-brand-border rounded-2xl">
          <BriefcaseIcon className="w-12 h-12 mx-auto mb-3 text-brand-subtle" />
          <p className="text-base font-semibold text-brand-text">No job matches found yet</p>
          <p className="text-xs mt-1 text-brand-muted max-w-sm mx-auto">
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
                tick={{ fontSize: 13, fontWeight: 600, fill: '#AAA9A1' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip 
                formatter={(value) => [`${value}% Match`, 'Confidence']}
                contentStyle={{
                  backgroundColor: '#141713',
                  border: '1px solid #2C302A',
                  borderRadius: '12px',
                  color: '#F3F1EC',
                  boxShadow: '0 14px 28px rgba(0,0,0,0.35)'
                }}
              />
              <Bar 
                dataKey="match" 
                fill="#B8A1FF" 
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
              className="p-4 rounded-2xl bg-[#111310] border border-brand-border space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-sm text-brand-text">
                  {role.name || role.role}
                </h4>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getScoreBadgeColor(role.match)}`}>
                  {role.match}% Match
                </span>
              </div>

              {role.required_skills && role.required_skills.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">Required Skills:</p>
                  <div className="flex flex-wrap gap-1">
                    {role.required_skills.slice(0, 5).map((sk, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-[#1C2119] text-brand-muted text-[11px]">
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
