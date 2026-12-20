import { Link } from 'react-router-dom';

const tools = [
  ['Privacy', '/privacy'], ['Terms', '/terms'],
  ['Resume analyzer', '/upload'],
  ['Job description match', '/dashboard?tab=matcher'],
  ['Interview studio', '/dashboard?tab=interview'],
  ['Skills and roadmap', '/dashboard?tab=development'],
];

export function Footer() {
  return <footer className="mt-16 border-t border-brand-border bg-[#0A0B0B] text-brand-muted">
    <div className="section-wrap grid gap-10 py-10 sm:grid-cols-[1fr_auto] sm:items-start">
      <div className="max-w-md"><Link to="/" className="inline-flex items-center gap-3 text-brand-text"><span className="grid h-8 w-8 place-items-center border border-[#75F0C1] font-display text-sm font-semibold text-brand-purple">N</span><span className="font-display text-base font-semibold">NamAI</span></Link><p className="mt-4 text-xs leading-relaxed">A personal workspace for resume review, role comparisons, interview practice, and career planning.</p></div>
      <nav aria-label="Career tools" className="grid grid-cols-2 gap-x-8 gap-y-3 text-xs">{tools.map(([label, path]) => <Link key={label} to={path} className="hover:text-brand-purple">{label}</Link>)}</nav>
    </div>
    <div className="section-wrap flex flex-col gap-2 border-t border-brand-border py-4 text-[10px] text-brand-subtle sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} NamAI</span><span>Analysis and recommendations should be reviewed before use.</span></div>
  </footer>;
}
