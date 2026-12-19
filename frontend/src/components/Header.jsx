import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, FileText, Menu, MessageSquareText, Milestone, Target, X } from 'lucide-react';
import { useAuth } from '../auth/useAuth';

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const tools = [
    { name: 'Resume intelligence', tab: 'analyzer', icon: FileText },
    { name: 'Role matching', tab: 'matcher', icon: Target },
    { name: 'Interview studio', tab: 'interview', icon: MessageSquareText },
    { name: 'Skills and roadmap', tab: 'development', icon: Milestone },
  ];
  const hidePrimaryNav = location.pathname === '/login' || location.pathname === '/signup';

  return (
    <header className="gsap-site-header sticky top-0 z-50 border-b border-brand-border bg-[#0A0B0B]/95">
      <nav className="section-wrap flex min-h-[68px] items-center justify-between gap-5" aria-label="Main navigation">
        <Link to="/" className="flex items-center gap-3" aria-label="NamAI home">
          <span className="gsap-brand-mark grid h-9 w-9 place-items-center border border-[#75F0C1] font-display text-lg font-semibold text-brand-purple">N</span>
          <span><span className="block font-display text-[15px] font-semibold tracking-tight">NamAI</span><span className="mt-0.5 hidden font-mono text-[9px] uppercase tracking-[.15em] text-brand-muted sm:block">Career copilot</span></span>
        </Link>
        {!hidePrimaryNav && <div className="gsap-desktop-nav hidden items-center gap-7 md:flex">
          <Link to="/" className={`text-xs transition-colors ${location.pathname === '/' ? 'text-brand-text' : 'text-brand-muted hover:text-brand-text'}`}>Platform</Link>
          <div className="gsap-tools-menu-wrap">
            <button type="button" aria-expanded={toolsOpen} aria-haspopup="menu" onClick={() => setToolsOpen((open) => !open)} className="gsap-tools-menu-trigger text-xs text-brand-muted hover:text-brand-text">Tools<ChevronDown size={13} className={toolsOpen ? 'rotate-180' : ''} /></button>
            {toolsOpen && <div className="gsap-tools-menu" role="menu">{tools.map(({ name, tab, icon: Icon }) => <Link key={tab} role="menuitem" to={user ? `/dashboard?tab=${tab}` : '/signup'} onClick={() => setToolsOpen(false)}><Icon size={15} /><span>{name}</span><ArrowUpRight size={12} /></Link>)}</div>}
          </div>
          <Link to="/#workflow" className="text-xs text-brand-muted transition-colors hover:text-brand-text">How it works</Link>
          <Link to="/dashboard" className="text-xs text-brand-muted transition-colors hover:text-brand-text">Workspace</Link>
        </div>}
        {!hidePrimaryNav && <div className="hidden items-center gap-4 md:flex">
          {user ? <><Link to="/dashboard" className="text-xs text-brand-muted hover:text-brand-text">{user.fullName || 'My account'}</Link><button type="button" onClick={() => logout().catch((error) => console.error('Sign out failed:', error))} className="text-xs text-brand-muted hover:text-brand-text">Sign out</button></> : <><Link to="/login" className="text-xs text-brand-muted hover:text-brand-text">Sign in</Link><Link to="/signup" className="btn-primary min-h-9 px-4 text-xs">Get started<ArrowUpRight size={14} /></Link></>}
        </div>}
        {!hidePrimaryNav && <button type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className="grid h-10 w-10 place-items-center border border-brand-border text-brand-text md:hidden">{mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}</button>}
      </nav>
      {mobileMenuOpen && <div className="gsap-mobile-nav border-t border-brand-border bg-[#10100F] px-5 py-4 md:hidden"><div className="mx-auto flex max-w-6xl flex-col gap-1"><Link to="/" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm text-brand-muted">Platform</Link><span className="px-3 pt-3 font-mono text-[9px] uppercase tracking-widest text-brand-muted">Tools</span>{tools.map(({ name, tab, icon: Icon }) => <Link key={tab} to={user ? `/dashboard?tab=${tab}` : '/signup'} onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-3 text-sm text-brand-muted"><Icon size={15} />{name}</Link>)}<Link to="/#workflow" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm text-brand-muted">How it works</Link>{user ? <button type="button" onClick={async () => { setMobileMenuOpen(false); await logout(); }} className="px-3 py-3 text-left text-sm text-brand-muted">Sign out</button> : <><Link to="/login" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm text-brand-muted">Sign in</Link><Link to="/signup" onClick={() => setMobileMenuOpen(false)} className="btn-primary mt-2 min-h-11 px-4 text-sm">Create account<ArrowUpRight size={15} /></Link></>}</div></div>}
    </header>
  );
}
