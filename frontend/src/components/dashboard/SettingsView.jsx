import React, { useState, useEffect } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { useAuth } from '../../auth/useAuth';
import SecuritySettings from './SecuritySettings';
import api, { checkHealth } from '../../services/api';
import {
  Settings as SettingsIcon,
  User,
  Cpu,
  Download,
  Trash2,
  Check,
  Save
} from 'lucide-react';

export default function SettingsView() {
  const [deletionError, setDeletionError] = useState('');
  const { state, dispatch, storageKey, syncStatus } = useAnalysis();
  const { user, setAiConsent, endSession } = useAuth();
  const profile = state.userProfile || {};

  const [fullName, setFullName] = useState(profile.fullName || user?.fullName || '');
  const [title, setTitle] = useState(profile.title || '');
  const [email, setEmail] = useState(profile.email || user?.email || '');
  const [targetRole, setTargetRole] = useState(profile.targetRole || '');
  const [experienceLevel, setExperienceLevel] = useState(profile.experienceLevel || 'Entry');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [systemHealth, setSystemHealth] = useState(null);
  const [consentSaving, setConsentSaving] = useState(false);

  useEffect(() => {
    checkHealth().then(setSystemHealth).catch(() => {});
  }, []);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    dispatch({
      type: 'UPDATE_USER_PROFILE',
      payload: {
        fullName,
        title,
        email,
        targetRole,
        experienceLevel
      }
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `NamAI_Career_Data_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchor.click();
  };

  const handleResetData = () => {
    if (window.confirm("Are you sure you want to reset your saved workspace data?")) {
      dispatch({ type: 'RESET', user });
    }
  };

  const handleAiConsent = async (event) => {
    setConsentSaving(true);
    try { await setAiConsent(event.target.checked); }
    catch (error) { console.error('Could not update AI consent:', error.message); }
    finally { setConsentSaving(false); }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl">
      {/* Header */}
      <div className="border-b border-[#2C2B28] pb-6">
        <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
          <SettingsIcon className="w-6 h-6 text-brand-purple" />
          Platform Settings & Profile
        </h2>
        <p className="text-xs text-brand-muted mt-1">
          Manage your personal profile, target career roles, AI engine preferences, and local data backups.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-2xl bg-brand-success/10 border border-brand-success/20 text-brand-success text-xs flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Profile configuration updated successfully!</span>
        </div>
      )}

      {/* Profile Information */}
      <form onSubmit={handleSaveProfile} className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-6">
        <div className="flex items-center justify-between border-b border-[#2C2B28] pb-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>Candidate Profile</span>
            </h3>
            <p className="text-xs text-brand-muted">Used for personalized resume analysis and AI mentoring.</p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-md shadow-brand-purple/20 transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-brand-muted font-medium">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2.5 text-brand-text focus:outline-none focus:border-brand-purple"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-brand-muted font-medium">Professional Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2.5 text-brand-text focus:outline-none focus:border-brand-purple"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-brand-muted font-medium">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2.5 text-brand-text focus:outline-none focus:border-brand-purple"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-brand-muted font-medium">Target Role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3 py-2.5 text-brand-text focus:outline-none focus:border-brand-purple"
            >
              <option value="Frontend Developer">Frontend Developer</option>
              <option value="Backend Developer">Backend Developer</option>
              <option value="Full Stack Engineer">Full Stack Engineer</option>
              <option value="Software Engineer">Software Engineer</option>
              <option value="AI Engineer">AI Engineer</option>
              <option value="GenAI Developer">GenAI Developer</option>
              <option value="Data Analyst">Data Analyst</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-brand-muted font-medium">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3 py-2.5 text-brand-text focus:outline-none focus:border-brand-purple"
            >
              <option value="Entry">Entry (0-2 years)</option>
              <option value="Mid">Mid (2-5 years)</option>
              <option value="Senior">Senior (5-8 years)</option>
              <option value="Lead / Staff">Lead / Staff (8+ years)</option>
            </select>
          </div>
        </div>
      </form>

      {/* AI Inference Architecture Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple flex items-center gap-2">
          <Cpu className="w-4 h-4 text-brand-cyan" />
          <span>AI Inference Status</span>
        </h3>

        <div className="p-4 rounded-2xl bg-[#161615] border border-[#2C2B28] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-brand-text flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${systemHealth?.status === 'OK' ? 'bg-brand-success' : 'bg-red-400'}`} />
              <span>Engine: {systemHealth?.mode === 'local' ? 'Local mode' : systemHealth?.hasApiKey ? 'Groq AI' : systemHealth ? 'Unavailable' : 'Checking backend…'}</span>
            </div>
            <p className="text-[11px] text-brand-muted">
              {systemHealth?.status !== 'OK'
                ? 'The backend is unavailable. Reconnect before using analysis tools.'
                : systemHealth.hasApiKey
                  ? user?.aiConsent ? 'Groq AI processing is enabled for this account.' : 'Groq is configured. External AI processing is blocked until you consent.'
                  : 'Local analysis requires local mode on the server.'}
            </p>
          </div>

          {systemHealth?.hasApiKey && (
            <label className="flex items-start gap-2 text-xs text-brand-muted max-w-xs">
              <input type="checkbox" checked={Boolean(user?.aiConsent)} disabled={consentSaving} onChange={handleAiConsent} className="mt-0.5 accent-[#BEA483]" />
              <span>I consent to sending prompts and resume text to Groq when I use AI features. I can revoke this choice here.</span>
            </label>
          )}
        </div>
      </div>

      {/* Data Management & Export */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple flex items-center gap-2">
          <Download className="w-4 h-4" />
          <span>Data Privacy & Portfolio Export</span>
        </h3>
        <p className="text-xs text-brand-muted">
          Workspace storage · {syncStatus}. Uploaded PDF files are processed in memory. If enabled and consented, resume text is sent to Groq for AI processing.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161615] hover:bg-[#272623] text-brand-text text-xs font-semibold border border-[#2C2B28] transition-colors"
          >
            <Download className="w-4 h-4 text-brand-cyan" />
            <span>Export Complete Portfolio (JSON)</span>
          </button>

          <button
            type="button"
            onClick={handleResetData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/30 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Workspace Data</span>
          </button>
        </div>
      </div>
      <SecuritySettings endSession={endSession} />
      <details className="surface p-4">
        <summary>Delete account</summary>
        <p className="my-4">Permanently remove your account, workspace, analyses and conversations. Re-enter your password to confirm.</p>
        <form onSubmit={async event => {
          event.preventDefault();
          const password = new FormData(event.currentTarget).get('password');
          if (!window.confirm('Permanently delete this account and all its saved data?')) return;
          try {
            await api.delete('/auth/account', { data: { password } });
            try { localStorage.removeItem(storageKey); } catch { /* Storage blocked. */ }
            window.location.replace('/');
          } catch (error) { setDeletionError(error.response?.data?.error || 'Deletion failed. Try again.'); }
        }}>
          <input required name="password" type="password" autoComplete="current-password" aria-label="Confirm password" className="field-control" />
          <button className="mt-4 text-red-300">Delete permanently</button>
          {deletionError && <p role="alert">{deletionError}</p>}
        </form>
      </details>
    </div>
  );
}
