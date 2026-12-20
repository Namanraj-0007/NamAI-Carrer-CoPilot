import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, FileText } from 'lucide-react';
import { useAuth } from '../auth/useAuth';

function ResumeLines() {
  return <><div className="h-2 w-2/3 rounded-sm bg-[#75F0C1]/45" /><div className="mt-2 h-1 w-full rounded-sm bg-[#75F0C1]/25" /><div className="mt-1.5 h-1 w-[86%] rounded-sm bg-[#75F0C1]/25" /><div className="mt-1.5 h-1 w-[94%] rounded-sm bg-[#75F0C1]/25" /></>;
}

export default function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) await register({ fullName: fullName.trim(), email: email.trim(), password });
      else await login({ email: email.trim(), password });
      const requestedPath = location.state?.from;
      const nextPath = ['/dashboard','/upload'].includes(requestedPath?.pathname)
        ? `${requestedPath.pathname}${requestedPath.search?.startsWith('?') ? requestedPath.search : ''}`
        : '/dashboard';
      navigate(nextPath, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not connect to the account service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-label="NamAI career intelligence">
        <div className="auth-paper" aria-hidden="true">
          <p className="font-display text-sm font-bold text-[#F3F1EC]">Professional profile</p>
          <p className="mt-1 text-[8px] uppercase tracking-[.14em] text-[#C6F36B]">Experience • Skills • Direction</p>
          <div className="mt-6"><ResumeLines /></div>
          <div className="mt-6 border-t border-[#F3F1EC] pt-4"><ResumeLines /></div>
          <div className="mt-6 border-t border-[#F3F1EC] pt-4"><ResumeLines /></div>
        </div>
        <div className="auth-folio" aria-hidden="true">
          <span className="data-label">Profile structure</span>
          <div className="mt-3 space-y-3">
            {['Experience', 'Skills', 'Education'].map((item, index) => <div key={item} className="flex items-center gap-3 text-xs"><span className="font-mono text-brand-purple">0{index + 1}</span><span className="h-px flex-1 bg-brand-border" /><span className="text-brand-text">{item}</span></div>)}
          </div>
        </div>
        <div className="auth-story-copy max-w-lg">
          <p className="eyebrow">A more considered career workspace</p>
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-medium leading-tight">Your experience deserves a clearer point of view.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-muted">Bring your resume, goals, and applications into one private space built to support your next move.</p>
          <div className="mt-6 inline-flex items-center gap-2 text-xs text-brand-muted"><FileText size={14} className="text-brand-purple" /> Resume intelligence · Role matching · Interview practice</div>
        </div>
      </section>

      <section className="auth-form-side">
        <div key={mode} className="w-full max-w-sm animate-in fade-in duration-300">
          <div className="mb-9">
            <p className="eyebrow">NamAI / Account</p>
            <h2 className="mt-3 font-display text-3xl font-semibold">{isSignup ? 'Create your account' : 'Welcome back'}</h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">{isSignup ? 'Set up a workspace for your career search.' : 'Sign in to return to your career workspace.'}</p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            {isSignup && <label className="block text-xs font-medium text-brand-muted">Full name<input autoComplete="name" required minLength={2} maxLength={80} value={fullName} onChange={(event) => setFullName(event.target.value)} className="field-control mt-2 text-sm" /></label>}
            <label className="block text-xs font-medium text-brand-muted">Email address<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="field-control mt-2 text-sm" /></label>
            <label className="block text-xs font-medium text-brand-muted">Password
              <span className="relative mt-2 block">
                <input type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={isSignup ? 12 : 1} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="field-control pr-12 text-sm" />
                <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-brand-muted hover:text-brand-text">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </span>
              {isSignup && <span className="mt-2 block text-[11px] text-brand-muted">Use at least 12 characters.</span>}
            </label>
            {error && <p role="alert" aria-live="polite" className="rounded-md border border-[#7C4242] bg-[#281819] px-3.5 py-3 text-sm text-[#E7B5AD]">{error}</p>}
            <button type="submit" disabled={submitting} className="btn-primary min-h-12 w-full px-5 text-sm disabled:cursor-wait disabled:opacity-60">{submitting ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}<ArrowRight size={16} /></button>
          </form>

          <p className="mt-7 text-center text-sm text-brand-muted">{isSignup ? 'Already have an account?' : 'New to NamAI?'}{' '}<Link to={isSignup ? '/login' : '/signup'} state={location.state} className="font-semibold text-brand-purple underline decoration-transparent underline-offset-4 hover:decoration-current">{isSignup ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="mt-9 border-t border-brand-border pt-5 text-center text-[11px] leading-relaxed text-brand-subtle">Your account data is stored in your private NamAI workspace. AI processing choices are available in Settings.</p>
        </div>
      </section>
    </main>
  );
}
