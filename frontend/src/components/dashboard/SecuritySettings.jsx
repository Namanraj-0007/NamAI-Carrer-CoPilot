import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function SecuritySettings({ endSession }) {
  const [sessions,setSessions] = useState([]);
  const [activity,setActivity] = useState([]);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [visible,setVisible] = useState(false);
  const [revision,refresh] = useState(0);

  useEffect(() => {
    const controller = new window.AbortController();
    const options = {signal:controller.signal};
    Promise.all([api.get('/auth/sessions',options),api.get('/auth/activity',options)])
      .then(([devices,events]) => {
        setSessions(devices.data.sessions);
        setActivity(events.data.activity);
      }).catch(() => { if (!controller.signal.aborted) setNotice('Could not load security details. Use Refresh to retry.'); });
    return () => controller.abort();
  },[revision]);

  async function run(action,message,exit=false) {
    setBusy(true);
    setNotice('');
    try {
      await action();
      if (exit) return endSession();
      setNotice(message);
      refresh(n=>n+1);
    } catch(error) { setNotice(error.response?.data?.error || 'Could not complete this action. Please retry.'); }
    finally { setBusy(false); }
  }

  function change(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    run(async()=>{
      await api.post('/auth/change-password',{currentPassword:fields.get('currentPassword'),newPassword:fields.get('newPassword')});
      form.reset();
      setVisible(false);
    },'Password changed. Other sessions were signed out.');
  }

  return <section className="surface space-y-4 p-4 text-sm sm:p-6" aria-labelledby="security-title">
    <header className="flex items-center justify-between gap-2">
      <h2 id="security-title" className="text-xl font-semibold">Security</h2>
      <button className="workspace-action" onClick={()=>{ setNotice(''); refresh(n=>n+1); }}>Refresh</button>
    </header>
    <h3>Active sessions</h3>
    {sessions.map(device=><div key={device.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-2">
      <span>{device.device}{device.current && ' · Current session'}
        <small className="block text-brand-muted">Last active {new Date(device.seen).toLocaleString()}</small>
      </span>
      <button className="workspace-action" disabled={busy} onClick={()=>run(()=>api.delete('/auth/sessions/'+encodeURIComponent(device.id)),'Session revoked.',device.current)}>
        {device.current ? 'Sign out here' : 'Revoke session'}
      </button>
    </div>)}
    <button disabled={busy} className="workspace-action" onClick={()=>run(()=>api.post('/auth/logout-all'),'',true)}>Sign out everywhere</button>
    <form onSubmit={change} className="grid max-w-lg gap-4 border-t border-brand-border pt-4">
      <label>Current password<input className="field-control mt-2" type={visible?'text':'password'} name="currentPassword" autoComplete="current-password" required maxLength={128}/></label>
      <label>New password (12–128 characters)<input className="field-control mt-2" type={visible?'text':'password'} name="newPassword" autoComplete="new-password" required minLength={12} maxLength={128}/></label>
      <label><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> Show passwords</label>
      <button className="workspace-primary justify-self-start" disabled={busy}>Change password</button>
    </form>
    <p role="status">{notice}</p>
    <details><summary className="cursor-pointer">Recent security activity</summary>
      {activity.map((item,i)=><p className="mt-2 text-xs" key={i}>{new Date(item.time).toLocaleString()} · {item.event} · {item.success?'Succeeded':'Failed'}</p>)}
    </details>
  </section>;
}
