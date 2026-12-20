import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BookOpenCheck, BriefcaseBusiness, ChevronLeft, ChevronRight, FileSearch, FileText, LayoutDashboard, Settings, Target, UserRound, X } from 'lucide-react';
import { useAnalysis } from '../../store/useAnalysis';
import { useAuth } from '../../auth/useAuth';

const GROUPS = [
  { label: 'Overview', items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }] },
  { label: 'Resume', items: [{ id: 'analyzer', label: 'Resume analyzer', icon: FileSearch }, { id: 'builder', label: 'Resume builder', icon: FileText }, { id: 'cover-letter', label: 'Cover letter', icon: BookOpenCheck }] },
  { label: 'Jobs', items: [{ id: 'matcher', label: 'Job matcher', icon: Target }, { id: 'tracker', label: 'Application tracker', icon: BriefcaseBusiness }] },
  { label: 'Growth', items: [{ id: 'development', label: 'Skill gap & roadmap', icon: Activity }, { id: 'interview', label: 'Interview practice', icon: UserRound }] },
  { label: 'Settings', items: [{ id: 'settings', label: 'Settings', icon: Settings }] },
];

export default function Sidebar({ activeTab, setActiveTab, mobileOpen, setMobileOpen }) {
  const { state } = useAnalysis();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const candidateName = state.analysis?.candidate_name || state.userProfile?.fullName || user?.fullName || 'Candidate';
  useEffect(() => { if (mobileOpen) setCollapsed(false); }, [mobileOpen]);
  const select = (id) => { setActiveTab(id); setMobileOpen?.(false); };
  const renderItem = ({ id, label, icon: Icon }) => <button type="button" key={id} onClick={() => select(id)} title={collapsed ? label : undefined} aria-current={activeTab === id ? 'page' : undefined} className={`workspace-nav-item ${activeTab === id ? 'is-active' : ''} ${collapsed ? 'is-collapsed' : ''}`}><Icon size={17} strokeWidth={1.7}/><span className={collapsed ? 'lg:sr-only' : ''}>{label}</span></button>;
  return <>{mobileOpen && <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="workspace-scrim lg:hidden"/>}<aside className={`workspace-sidebar ${mobileOpen ? 'mobile-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}><div className="sidebar-brand-row"><Link to="/dashboard" className="sidebar-brand" title="NamAI overview"><span className="brand-monogram">N</span>{!collapsed && <span><b>NamAI</b><small>Career workspace</small></span>}</Link><button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="sidebar-mobile-close lg:hidden"><X size={17}/></button><button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} className="sidebar-collapse hidden lg:grid">{collapsed ? <ChevronRight size={16}/> : <ChevronLeft size={16}/>}</button></div><nav className="sidebar-nav" aria-label="Career workspace">{GROUPS.map((group) => <div className="sidebar-nav-group" key={group.label}><p className={collapsed ? 'lg:sr-only' : ''}>{group.label}</p>{group.items.map(renderItem)}</div>)}</nav><div className="sidebar-account"><div className="sidebar-profile"><span>{candidateName.charAt(0).toUpperCase()}</span>{!collapsed && <div><b>{candidateName}</b><small>Personal workspace</small></div>}</div><button type="button" onClick={() => logout().catch(() => {})} title={collapsed ? 'Sign out' : undefined} className="sidebar-signout">Sign out</button></div></aside></>;
}
