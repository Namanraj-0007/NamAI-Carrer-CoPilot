export default function DashboardCard({ title, value, icon, badge, children }) {
  return (
    <div className="group relative glass-card rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 border hover:border-indigo-400/50 hover:-translate-y-1 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center text-2xl shadow-sm group-hover:scale-105 transition-transform">
            {icon}
          </div>
          {badge && (
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50">
              {badge}
            </span>
          )}
        </div>

        <div className="space-y-1 mb-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            {value}
          </div>
        </div>
      </div>

      <div className="pt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
        {children}
      </div>
    </div>
  );
}
