import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import {
  Kanban,
  Table as TableIcon,
  Plus,
  Trash2,
  Edit2,
  DollarSign,
  Search,
  Clock,
  X
} from 'lucide-react';

const STATUSES = [
  { id: 'Interested', label: 'Saved', color: 'border-brand-border text-brand-muted bg-[#22211F]' },
  { id: 'Applied', label: 'Applied', color: 'border-brand-purple/40 text-brand-purple bg-brand-purple/10' },
  { id: 'Assessment', label: 'Assessment', color: 'border-brand-warning/40 text-brand-warning bg-brand-warning/10' },
  { id: 'Interview', label: 'Interview', color: 'border-brand-cyan/40 text-brand-cyan bg-brand-cyan/10' },
  { id: 'Shortlisted', label: 'Shortlisted', color: 'border-brand-purple/40 text-brand-purple bg-brand-purple/10' },
  { id: 'Offer', label: 'Offer', color: 'border-brand-success/40 text-brand-success bg-brand-success/10' },
  { id: 'Rejected', label: 'Rejected', color: 'border-[#7C4242] text-[#D77979] bg-[#281819]' }
];

export default function ApplicationTrackerView() {
  const { state, dispatch } = useAnalysis();
  const applications = state.applications || [];

  const [viewMode, setViewMode] = useState('kanban'); // 'kanban', 'table'
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    company: '',
    position: '',
    location: '',
    salary: '',
    status: 'Applied',
    appliedDate: new Date().toISOString().split('T')[0],
    interviewDate: '',
    notes: '',
    jobUrl: ''
  });

  const handleOpenAdd = () => {
    setEditingApp(null);
    setFormData({
      company: '',
      position: '',
      location: '',
      salary: '',
      status: 'Applied',
      appliedDate: new Date().toISOString().split('T')[0],
      interviewDate: '',
      notes: '',
      jobUrl: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (app) => {
    setEditingApp(app);
    setFormData({ ...app });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.company || !formData.position) return;

    if (editingApp) {
      dispatch({
        type: 'UPDATE_APPLICATION',
        payload: { ...formData, id: editingApp.id, statusChangedAt: editingApp.status === formData.status ? editingApp.statusChangedAt : Date.now() }
      });
    } else {
      dispatch({
        type: 'ADD_APPLICATION',
        payload: { ...formData, statusChangedAt: Date.now(), id: `app-${Date.now()}` }
      });
    }
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    dispatch({ type: 'DELETE_APPLICATION', payload: id });
  };

  const handleStatusChange = (appId, newStatus) => {
    dispatch({
      type: 'UPDATE_APPLICATION',
      payload: { id: appId, status: newStatus, statusChangedAt: Date.now() }
    });
  };

  // Filtered applications
  const filtered = applications.filter((app) => {
    const matchesSearch = (app.company || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (app.position || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  // Analytics Metrics
  const totalApps = applications.length;
  const inInterview = applications.filter(a => a.status === 'Interview' || a.status === 'Assessment').length;
  const offersCount = applications.filter(a => a.status === 'Offer').length;
  const conversionRate = totalApps > 0 ? Math.round(((inInterview + offersCount) / totalApps) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2C2B28] pb-6">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
            <Kanban className="w-6 h-6 text-brand-purple" />
            Job Application Pipeline
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Track and manage your applications, interviews, feedback, and offers in one organized dashboard.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl bg-[#161615] border border-[#2C2B28] p-1">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg text-xs font-semibold ${viewMode === 'kanban' ? 'bg-brand-purple text-[#111110]' : 'text-brand-muted'}`}
              title="Kanban Board View"
            >
              <Kanban className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold ${viewMode === 'table' ? 'bg-brand-purple text-[#111110]' : 'text-brand-muted'}`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-lg shadow-brand-purple/20 transition-all hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {/* Analytics Summary Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4 border border-[#2C2B28]">
          <span className="text-[11px] font-bold text-brand-muted uppercase">Total Tracked</span>
          <div className="text-2xl font-mono font-bold text-brand-text mt-1">{totalApps}</div>
        </div>
        <div className="glass-card rounded-2xl p-4 border border-[#2C2B28]">
          <span className="text-[11px] font-bold text-brand-cyan uppercase">Interviews Active</span>
          <div className="text-2xl font-mono font-bold text-brand-cyan mt-1">{inInterview}</div>
        </div>
        <div className="glass-card rounded-2xl p-4 border border-[#2C2B28]">
          <span className="text-[11px] font-bold text-brand-success uppercase">Offers Received</span>
          <div className="text-2xl font-mono font-bold text-brand-success mt-1">{offersCount}</div>
        </div>
        <div className="glass-card rounded-2xl p-4 border border-[#2C2B28]">
          <span className="text-[11px] font-bold text-brand-purple uppercase">Interview Rate</span>
          <div className="text-2xl font-mono font-bold text-brand-purple mt-1">{conversionRate}%</div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-brand-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search company or position..."
            className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] pl-9 pr-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              filterStatus === 'all'
                ? 'bg-[#22211F] text-brand-text border border-brand-purple/40'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            All ({applications.length})
          </button>
          {STATUSES.map((st) => (
            <button
              key={st.id}
              onClick={() => setFilterStatus(st.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap border transition-colors ${
                filterStatus === st.id ? st.color : 'text-brand-subtle border-transparent hover:text-brand-muted'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-flow-col md:auto-cols-[240px] md:grid-cols-none gap-4 overflow-x-auto pb-4">
          {STATUSES.map((st) => {
            const columnApps = filtered.filter(a => a.status === st.id);

            return (
              <div
                key={st.id}
                onDragOver={event => event.preventDefault()}
                onDrop={event => {
                  event.preventDefault();
                  const id = event.dataTransfer.getData('application/x-namai-id');
                  const source = applications.find(item => String(item.id) === id);
                  if (source && source.status !== st.id) handleStatusChange(source.id, st.id);
                }}
                className="rounded-2xl bg-[#161615] border border-[#2C2B28] p-3 flex flex-col min-w-[240px] xl:min-w-0"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 border-b border-[#2C2B28] mb-3">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${st.color}`}>
                    {st.label}
                  </span>
                  <span className="text-xs font-mono text-brand-muted">{columnApps.length}</span>
                </div>

                {/* Cards in Column */}
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-0.5">
                  {columnApps.map((app) => (
                    <div
                      key={app.id}
                      draggable
                      onDragStart={event => event.dataTransfer.setData('application/x-namai-id', String(app.id))}
                      className="p-3.5 rounded-xl bg-[#22211F] border border-[#2C2B28] hover:border-brand-purple/40 transition-all space-y-2.5 group"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          {!['Interested','Offer','Rejected'].includes(app.status) && Date.now() - (app.statusChangedAt || Date.parse(app.appliedDate)) >= 7 * 86400000 && <span className="text-xs text-brand-warning">Follow up</span>}
                          <h4 className="text-xs font-bold text-brand-text leading-snug">
                            {app.position}
                          </h4>
                          <span className="text-[11px] text-brand-cyan font-medium">
                            {app.company}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleOpenEdit(app)}
                            className="text-brand-subtle hover:text-brand-text p-0.5"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDelete(app.id)}
                            className="text-brand-subtle hover:text-red-400 p-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {app.salary && (
                        <div className="text-[10px] text-brand-muted flex items-center gap-1">
                          <DollarSign className="w-3 h-3 text-brand-success" />
                          <span>{app.salary}</span>
                        </div>
                      )}

                      {app.interviewDate && (
                        <div className="text-[10px] text-brand-warning flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          <span>Interview: {app.interviewDate}</span>
                        </div>
                      )}

                      {app.notes && (
                        <p className="text-[11px] text-brand-muted line-clamp-2 leading-relaxed">
                          {app.notes}
                        </p>
                      )}

                      {/* Quick Status Select */}
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="w-full text-[10px] font-semibold bg-[#161615] text-brand-muted border border-[#2C2B28] rounded-lg px-2 py-1 focus:outline-none focus:border-brand-purple"
                      >
                        {STATUSES.map(s => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  ))}

                  {columnApps.length === 0 && (
                    <div className="py-8 text-center text-[11px] text-brand-subtle">
                      No applications
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="glass-card rounded-3xl border border-[#2C2B28] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#161615] text-brand-subtle uppercase text-[10px] font-semibold border-b border-[#2C2B28]">
                <tr>
                  <th className="py-3 px-4">Company & Position</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Applied Date</th>
                  <th className="py-3 px-4">Interview Date</th>
                  <th className="py-3 px-4">Compensation</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2C2B28]">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-[#161615]/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-brand-text">{app.position}</div>
                      <div className="text-[11px] text-brand-cyan">{app.company}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="text-xs bg-[#161615] text-brand-text border border-[#2C2B28] rounded-lg px-2 py-1"
                      >
                        {STATUSES.map(s => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono text-brand-muted">{app.appliedDate || '—'}</td>
                    <td className="py-3 px-4 font-mono text-brand-warning">{app.interviewDate || '—'}</td>
                    <td className="py-3 px-4 font-mono text-brand-muted">{app.salary || '—'}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(app)}
                        className="text-brand-subtle hover:text-brand-text"
                      >
                        <Edit2 className="w-3.5 h-3.5 inline" />
                      </button>
                      <button
                        onClick={() => handleDelete(app.id)}
                        className="text-brand-subtle hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Application Modal Dialog */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#161615] border border-[#2C2B28] p-6 sm:p-8 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#2C2B28] pb-4">
              <h3 className="font-display text-base font-bold text-brand-text">
                {editingApp ? 'Edit Application' : 'Add New Job Application'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-brand-subtle hover:text-brand-text"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-brand-muted font-medium">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] px-3.5 py-2 text-brand-text focus:outline-none focus:border-brand-purple"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-brand-muted font-medium">Position Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] px-3.5 py-2 text-brand-text focus:outline-none focus:border-brand-purple"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-brand-muted font-medium">Pipeline Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] px-3 py-2 text-brand-text focus:outline-none focus:border-brand-purple"
                  >
                    {STATUSES.map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-brand-muted font-medium">Compensation / Salary</label>
                  <input
                    type="text"
                    placeholder="e.g. $150k - $175k"
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                    className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] px-3.5 py-2 text-brand-text focus:outline-none focus:border-brand-purple"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-brand-muted font-medium">Applied Date</label>
                  <input
                    type="date"
                    value={formData.appliedDate}
                    onChange={(e) => setFormData({ ...formData, appliedDate: e.target.value })}
                    className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] px-3.5 py-2 text-brand-text focus:outline-none focus:border-brand-purple font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-brand-muted font-medium">Interview Date (if scheduled)</label>
                  <input
                    type="date"
                    value={formData.interviewDate}
                    onChange={(e) => setFormData({ ...formData, interviewDate: e.target.value })}
                    className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] px-3.5 py-2 text-brand-text focus:outline-none focus:border-brand-purple font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-brand-muted font-medium">Notes & Next Steps</label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Completed recruiter screen, need to review system design..."
                  className="w-full rounded-xl bg-[#22211F] border border-[#2C2B28] p-3 text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-brand-muted hover:text-brand-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] font-bold shadow-md shadow-brand-purple/20"
                >
                  {editingApp ? 'Save Changes' : 'Create Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
