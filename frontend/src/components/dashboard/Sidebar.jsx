import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseBusiness, ChevronDown, ChevronLeft, ChevronRight, FileSearch, LayoutDashboard, MessageSquareText, Milestone, Settings, Target, UserRound, X } from 'lucide-react';
import { useAnalysis } from '../../store/useAnalysis';
import { useAuth } from '../../auth/useAuth';

const WORKSPACE_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Resume intelligence', icon: FileSearch },
  { id: 'roadmap', label: 'Career roadmap', icon: Milestone },
  { id: 'interview', label: 'Interview preparation', icon: UserRound },
];

const PERSONAL_ITEMS = [
  { id: 'saved-analyses', label: 'Saved analyses', icon: FileSearch },
  { id: 'ask-ai', label: 'Conversations', icon: MessageSquareText },
];

const MORE_ITEMS = [
  { id: 'matcher', label: 'Job comparison', icon: Target },
  { id: 'development', label: 'Skill gap analysis', icon: Milestone },
  { id: 'builder', label: 'Resume builder', icon: FileSearch },
  { id: 'cover-letter', label: 'Cover letter', icon: BriefcaseBusiness },
  { id: 'tracker', label: 'Application tracker', icon: BriefcaseBusiness },
];

export default function Sidebar({ activeTab, setActiveTab, mobileOpen, setMobileOpen }) {
  const { state } = useAnalysis();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(MORE_ITEMS.some((item) => item.id === activeTab));
  const candidateName = state.analysis?.candidate_name || state.userProfile?.fullName || user?.fullName || 'Candidate';

  useEffect(() => { if (mobileOpen) setCollapsed(false); }, [mobileOpen]);

  const select = (id) => { setActiveTab(id); setMobileOpen?.(false); };
  const renderItem = ({ id, label, icon: Icon }) => {
    const active = activeTab === id;
    return <button type="button" key={id} onClick={() => select(id)} title={collapsed ? label : undefined} aria-current={active ? 'page' : undefined} className={`workspace-nav-item ${active ? 'is-active' : ''} ${collapsed ? 'is-collapsed' : ''}`}>
      <Icon size={17} strokeWidth={1.7} /><span className={collapsed ? 'lg:sr-only' : ''}>{label}</span>
    </button>;
  };

  return <>
    {mobileOpen && <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="workspace-scrim lg:hidden" />}
    <aside className={`workspace-sidebar ${mobileOpen ? 'mobile-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-brand-row">
        <Link to="/dashboard" className="sidebar-brand" title="NamAI overview"><span className="brand-monogram">N</span>{!collapsed && <span><b>NamAI</b><small>Career workspace</small></span>}</Link>
        <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="sidebar-mobile-close lg:hidden"><X size={17} /></button>
        <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} className="sidebar-collapse hidden lg:grid">{collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
      </div>

      <nav className="sidebar-nav" aria-label="Career workspace">
        <div className="sidebar-nav-group"><p className={collapsed ? 'lg:sr-only' : ''}>Workspace</p>{WORKSPACE_ITEMS.map(renderItem)}</div>
        <div className="sidebar-nav-group"><p className={collapsed ? 'lg:sr-only' : ''}>Your work</p>{PERSONAL_ITEMS.map(renderItem)}</div>
        <div className="sidebar-nav-group">
          <button type="button" aria-label={collapsed ? 'Tools' : undefined} title={collapsed ? 'Tools' : undefined} aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)} className={`sidebar-group-toggle ${collapsed ? 'is-collapsed' : ''}`}>
            {collapsed ? <BriefcaseBusiness size={16} /> : <>Tools<ChevronDown size={14} className={moreOpen ? 'rotate-180' : ''} /></>}
          </button>
          {moreOpen && MORE_ITEMS.map(renderItem)}
        </div>
      </nav>

      <div className="sidebar-account">
        {renderItem({ id: 'settings', label: 'Settings', icon: Settings })}
        <div className="sidebar-profile"><span>{candidateName.charAt(0).toUpperCase()}</span>{!collapsed && <div><b>{candidateName}</b><small>Personal workspace</small></div>}</div>
        <button type="button" onClick={() => logout().catch(() => {})} title={collapsed ? 'Sign out' : undefined} className="sidebar-signout">Sign out</button>
      </div>
    </aside>
  </>;
}
