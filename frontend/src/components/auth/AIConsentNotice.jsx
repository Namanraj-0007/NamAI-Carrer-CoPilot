import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkHealth } from '../../services/api';
import { useAuth } from '../../auth/useAuth';

export default function AIConsentNotice() {
  const { user, setAiConsent } = useAuth();
  const [aiEnabled, setAiEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    checkHealth().then((health) => { if (active) setAiEnabled(Boolean(health.hasApiKey)); });
    return () => { active = false; };
  }, []);

  if (!aiEnabled || user?.aiConsent) return null;

  const enableConsent = async () => {
    setSaving(true);
    setError('');
    try { await setAiConsent(true); }
    catch { setError('Could not save your consent choice. Please try again.'); }
    finally { setSaving(false); }
  };

  return (
    <aside className="mb-6 rounded-2xl border border-brand-warning/30 bg-brand-warning/10 p-4 text-xs text-brand-text" aria-live="polite">
      <p className="font-bold">External AI processing is available</p>
      <p className="mt-1 leading-relaxed">When enabled, resume text and prompts sent through AI features are processed by Groq. Without consent, external AI requests are blocked. Local mode runs on the NamAI server. You can change this later in Settings.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={enableConsent} disabled={saving} className="rounded-lg bg-brand-warning px-3 py-2 font-bold text-[#0A0B0B] disabled:opacity-60">
          {saving ? 'Saving…' : 'Allow external AI processing'}
        </button>
        <Link to="/dashboard?tab=settings" className="underline underline-offset-2">Review Settings</Link>
      </div>
      {error && <p role="alert" className="mt-2 text-red-200">{error}</p>}
    </aside>
  );
}
