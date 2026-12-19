import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, BriefcaseBusiness, FileText, MessageSquareText, Milestone, MoveUpRight, ShieldCheck, Target, TrendingUp } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAnalysis } from '../store/useAnalysis';
import { useAuth } from '../auth/useAuth';
import { analyzeResume } from '../services/api';
import { useGsapPageMotion } from '../hooks/useGsapPageMotion';

gsap.registerPlugin(ScrollTrigger);

const SAMPLE_RESUME_TEXT = `ALEX CHEN\nFull Stack Software Engineer | alex.chen@example.com | San Francisco, CA\n\nPROFESSIONAL SUMMARY\nFull Stack Engineer with experience building web applications using React, TypeScript, Node.js, and PostgreSQL.\n\nTECHNICAL SKILLS\nReact, TypeScript, JavaScript, Tailwind CSS, Node.js, REST APIs, PostgreSQL, Docker\n\nPROFESSIONAL EXPERIENCE\nSenior Frontend Engineer | TechFlow Solutions | 2022 - Present\n- Built a component design system in React and Tailwind CSS used across four engineering teams.\n- Improved page performance by 42% through bundle optimization and Core Web Vitals improvements.\n\nEDUCATION\nB.S. in Computer Science | University of California, Berkeley`;

const PREVIEW_SECTIONS = {
  resume: { label: 'Resume', eyebrow: '01 / Understand your story', title: 'See the strengths in your experience.', rows: [['01', 'Experience & outcomes'], ['02', 'Skills already in your resume'], ['03', 'Sections to strengthen']] },
  roles: { label: 'Role fit', eyebrow: '02 / Choose a direction', title: 'Compare your story with a real opportunity.', rows: [['01', 'Paste a job description'], ['02', 'Review matching evidence'], ['03', 'Find skills to address']] },
  prepare: { label: 'Prepare', eyebrow: '03 / Make your next move', title: 'Turn what you learn into action.', rows: [['01', 'Practice role-specific interviews'], ['02', 'Build a focused roadmap'], ['03', 'Track applications in one place']] },
};

const TOOLS = [
  { number: '01', title: 'Resume intelligence', body: 'Read the experience and skills you already have.', icon: FileText, tab: 'analyzer', accent: 'mint' },
  { number: '02', title: 'Role matching', body: 'Compare your resume with a job you choose.', icon: Target, tab: 'matcher', accent: 'lilac' },
  { number: '03', title: 'Interview studio', body: 'Practice questions built around your target role.', icon: MessageSquareText, tab: 'interview', accent: 'orange' },
  { number: '04', title: 'Skills and roadmap', body: 'Review skill gaps and keep your next steps together.', icon: Milestone, tab: 'development', accent: 'blue' },
];

const tickerItems = ['Your experience', 'Your direction', 'Your next move', 'Built around you'];

export default function Landing() {
  const navigate = useNavigate();
  const { dispatch } = useAnalysis();
  const { user } = useAuth();
  const [preview, setPreview] = useState('resume');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const pageRef = useRef(null);
  const heroRef = useRef(null);
  const previewRef = useRef(null);
  useGsapPageMotion(pageRef);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const coarsePointer = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const context = gsap.context(() => {
      gsap.to('.hero-orbit--one', { rotate: 360, duration: 35, repeat: -1, ease: 'none' });
      gsap.to('.hero-orbit--two', { rotate: -360, duration: 48, repeat: -1, ease: 'none' });
      gsap.to('.career-ticker-track', { xPercent: -50, duration: 28, repeat: -1, ease: 'none' });

      gsap.fromTo('.hero-spark', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .8, stagger: .12, delay: .45, ease: 'back.out(2)' });
      gsap.fromTo('.hero-visual-card', { y: 48, rotate: 5, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 1.05, delay: .25, ease: 'power3.out' });

      gsap.utils.toArray('.tool-card').forEach((card, index) => {
        gsap.fromTo(card, { y: 70, rotateX: 7, opacity: 0 }, {
          y: 0, rotateX: 0, opacity: 1, duration: .8, delay: index * .08, ease: 'power3.out',
          scrollTrigger: { trigger: card, start: 'top 88%', once: true },
        });
      });

      gsap.fromTo('.career-statement-word', { yPercent: 35, opacity: .2 }, {
        yPercent: 0, opacity: 1, stagger: .12, ease: 'none',
        scrollTrigger: { trigger: '.career-statement', start: 'top 78%', end: 'bottom 60%', scrub: 1 },
      });

      if (!coarsePointer) {
        const visual = heroRef.current;
        const card = visual?.querySelector('.hero-visual-card');
        const move = (event) => {
          const rect = visual.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - .5;
          const y = (event.clientY - rect.top) / rect.height - .5;
          gsap.to(card, { rotateY: x * 10, rotateX: -y * 7, x: x * 9, y: y * 9, duration: .5, ease: 'power2.out', overwrite: 'auto' });
          gsap.to('.hero-cursor-glow', { x: event.clientX - rect.left, y: event.clientY - rect.top, opacity: 1, duration: .35, ease: 'power2.out' });
        };
        const reset = () => {
          gsap.to(card, { rotateY: 0, rotateX: 0, x: 0, y: 0, duration: .7, ease: 'power3.out' });
          gsap.to('.hero-cursor-glow', { opacity: 0, duration: .4 });
        };
        visual?.addEventListener('pointermove', move);
        visual?.addEventListener('pointerleave', reset);
        context.add(() => {
          visual?.removeEventListener('pointermove', move);
          visual?.removeEventListener('pointerleave', reset);
        });
      }
    }, page);
    return () => context.revert();
  }, []);

  useLayoutEffect(() => {
    if (!previewRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const context = gsap.context(() => gsap.fromTo('.preview-row', { x: 20, opacity: 0 }, { x: 0, opacity: 1, duration: .4, stagger: .07, ease: 'power2.out' }), previewRef);
    return () => context.revert();
  }, [preview]);

  const handleDemo = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/dashboard' } } });
      return;
    }
    setLoadingDemo(true);
    dispatch({ type: 'LOADING' });
    try {
      const response = await analyzeResume(SAMPLE_RESUME_TEXT);
      if (response?.analysis) dispatch({ type: 'ANALYSIS_SUCCESS', payload: response.analysis });
      navigate('/dashboard');
    } catch {
      dispatch({ type: 'ERROR', payload: 'The sample resume could not be analyzed. Try again or upload your own.' });
      navigate('/dashboard');
    } finally {
      setLoadingDemo(false);
    }
  };

  const activePreview = PREVIEW_SECTIONS[preview];
  const destination = (tab) => user ? `/dashboard?tab=${tab}` : '/signup';

  return (
    <main ref={pageRef} className="landing-page landing-gsap pb-8">
      <section className="section-wrap landing-hero gsap-hero">
        <div className="hero-copy gsap-hero-copy">
          <p className="eyebrow flex items-center gap-3"><span className="gsap-live-dot" /> Career moves, with more clarity</p>
          <h1 data-split-reveal className="hero-title gsap-hero-title">Make your next<br /><span className="hero-title-outline">move</span> <em>matter.</em></h1>
          <p className="gsap-hero-description">A career copilot that turns your experience into a clear plan for what comes next.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to={user ? '/dashboard' : '/signup'} className="btn-primary gsap-cta min-h-12 px-6 text-sm">{user ? 'Open your workspace' : 'Get started'}<ArrowRight size={16} /></Link>
            <Link to="#tools" className="btn-secondary min-h-12 px-6 text-sm">Explore the tools<ArrowDown size={15} /></Link>
          </div>
          <div className="gsap-hero-proof"><span><ShieldCheck size={14} /> Private workspace</span><span><FileText size={14} /> Your resume, your goals</span></div>
        </div>

        <div ref={heroRef} className="hero-visual gsap-hero-visual" aria-label="Interactive career workspace illustration">
          <div className="hero-cursor-glow" />
          <div className="hero-orbit hero-orbit--one"><span /><i /><b /></div>
          <div className="hero-orbit hero-orbit--two"><span /><i /></div>
          <span className="hero-spark hero-spark--a">✳</span><span className="hero-spark hero-spark--b">✦</span><span className="hero-spark hero-spark--c">✳</span>
          <article className="hero-visual-card">
            <div className="career-window-bar"><span /><span /><span /><small>namai / career-map</small><ArrowUpRight size={13} /></div>
            <div className="career-window-content">
              <div className="career-window-side"><span className="career-mini-logo">N</span><span className="career-side-line active" /><span className="career-side-line" /><span className="career-side-line" /><span className="career-side-line" /></div>
              <div className="career-map">
                <div className="career-map-top"><div><span className="data-label">Your career map</span><h2>Alex Chen <span>↗</span></h2><p>Software engineer · San Francisco</p></div><span className="career-status"><i /> In progress</span></div>
                <div className="career-map-chart"><div className="chart-grid" /><svg viewBox="0 0 440 150" preserveAspectRatio="none" aria-hidden="true"><path className="chart-path-shadow" d="M2 125 C55 119,63 93,105 101 S157 113,191 75 S250 91,287 52 S338 63,374 31 S419 38,438 9" /><path className="chart-path" d="M2 125 C55 119,63 93,105 101 S157 113,191 75 S250 91,287 52 S338 63,374 31 S419 38,438 9" /><circle cx="287" cy="52" r="4" /></svg><div className="chart-caption"><span>Experience</span><span>Direction</span><span>Next step</span></div></div>
                <div className="career-map-bottom"><div><span className="career-mini-icon mint"><FileText size={13} /></span><span><b>Resume review</b><small>Ready to explore</small></span></div><div><span className="career-mini-icon lilac"><Target size={13} /></span><span><b>Role match</b><small>Choose a role</small></span></div><span className="career-map-arrow">↗</span></div>
              </div>
            </div>
            <span className="career-floating-note"><i /> Built around your experience</span>
          </article>
        </div>
      </section>

      <div className="career-ticker" aria-label="Your experience, your direction, your next move, built around you"><div className="career-ticker-track">{[...tickerItems, ...tickerItems].map((item, index) => <span key={`${item}-${index}`}>{item}<i>✳</i></span>)}</div></div>

      <section className="section-wrap career-statement-wrap">
        <div className="career-statement" aria-label="Make your experience work for what comes next">
          <span className="data-label">A better way to move forward</span>
          <p><span className="career-statement-word">Your experience</span> <span className="career-statement-word accent-lime">isn't a finished story.</span> <span className="career-statement-word">Find the direction</span> <span className="career-statement-word">that makes it</span> <span className="career-statement-word accent-lilac">go further.</span></p>
        </div>
      </section>

      <section id="tools" className="section-wrap gsap-tools-section scroll-mt-24">
        <div className="gsap-section-heading"><div><p className="eyebrow">The career toolkit</p><h2 data-split-reveal>Everything moves<br />with <em>you.</em></h2></div><p>Four focused tools. One connected workspace. Your next move starts wherever you are.</p></div>
        <div className="gsap-tool-grid">
          {TOOLS.map(({ number, title, body, icon: Icon, tab, accent }) => <Link key={number} to={destination(tab)} className={`tool-card tool-card--${accent}`}>
            <div className="tool-card-top"><span className="tool-card-number">{number} / 04</span><MoveUpRight size={18} className="tool-card-arrow" /></div>
            <div className="tool-card-icon"><Icon size={23} strokeWidth={1.6} /></div>
            <div className="tool-card-copy"><h3>{title}</h3><p>{body}</p></div>
            <div className="tool-card-art" aria-hidden="true"><span /><span /><span /><span /></div>
            <span className="tool-card-link">Explore tool <ArrowRight size={14} /></span>
          </Link>)}
        </div>
      </section>

      <section className="section-wrap gsap-product-section" data-reveal>
        <div className="gsap-product-copy"><p className="eyebrow">One story, many possibilities</p><h2>Everything you need to make your next move.</h2><p>Your workspace connects the pieces: understand your resume, compare a real role, prepare for the conversation, and keep your progress in view.</p><Link to={user ? '/dashboard' : '/signup'} className="text-link">See your workspace <MoveUpRight size={15} /></Link></div>
        <div className="gsap-preview-shell">
          <div className="gsap-preview-head"><div><span className="data-label">Career copilot / 01</span><h3>Your path, in progress.</h3></div><span className="preview-live"><i /> Personal workspace</span></div>
          <div className="gsap-preview-tabs" role="tablist" aria-label="Career copilot preview">{Object.entries(PREVIEW_SECTIONS).map(([id, item], index) => <button key={id} role="tab" aria-selected={preview === id} className="gsap-preview-tab" onClick={() => setPreview(id)}><span>0{index + 1}</span>{item.label}</button>)}</div>
          <div className="gsap-preview-content" ref={previewRef}>
            <div className="gsap-preview-intro"><span className="data-label">{activePreview.eyebrow}</span><h4>{activePreview.title}</h4><p>Work with information you provide and review each recommendation before you use it.</p><Link to={destination(preview === 'resume' ? 'analyzer' : preview === 'roles' ? 'matcher' : 'interview')} className="text-link">Open {activePreview.label.toLowerCase()} tools <ArrowRight size={14} /></Link></div>
            <div className="gsap-preview-rows">{activePreview.rows.map(([number, label]) => <div className="preview-row" key={number}><span>{number}</span><b>{label}</b><ArrowUpRight size={14} /></div>)}</div>
          </div>
          <div className="gsap-preview-foot"><span><ShieldCheck size={13} /> Recommendations stay yours to review</span><span>Interactive preview</span></div>
        </div>
      </section>

      <section id="workflow" className="section-wrap gsap-showcase-section scroll-mt-24">
        <div className="gsap-showcase-top"><div><p className="eyebrow">Your career, in motion</p><h2 data-split-reveal>Make space for<br /><em>what's next.</em></h2></div><div className="gsap-showcase-note"><span className="data-label">A considered workflow</span><p>Start with the experience you have. Add the direction you want. Keep the next step within reach.</p><Link to={user ? '/dashboard' : '/signup'} className="text-link">Start building your path <ArrowUpRight size={15} /></Link></div></div>
        <div className="gsap-workflow-strip">{[['01', 'Know your story', 'Resume intelligence'], ['02', 'Choose a direction', 'Role comparison'], ['03', 'Build momentum', 'Interview & roadmap']].map(([number, title, note]) => <div key={number}><span>{number}</span><b>{title}</b><small>{note}</small><i>↗</i></div>)}</div>
      </section>

      <section className="section-wrap gsap-final-cta" data-reveal><div><span className="data-label">The next move is yours</span><h2>Ready when <em>you are.</em></h2><p>Bring your resume. Bring a role in mind. Start making your next step clearer.</p></div><div className="gsap-final-actions"><Link to={user ? '/dashboard' : '/signup'} className="btn-primary min-h-12 px-6 text-sm">{user ? 'Open your workspace' : 'Create your workspace'}<ArrowRight size={16} /></Link><button type="button" onClick={handleDemo} disabled={loadingDemo} className="gsap-sample-link">{loadingDemo ? 'Preparing sample…' : 'Explore with a sample resume'} <ArrowUpRight size={14} /></button></div><div className="gsap-cta-orbit" aria-hidden="true"><span>✳</span><i /></div></section>

      <div className="section-wrap gsap-trust-row"><span><BriefcaseBusiness size={14} /> Real job descriptions</span><span><TrendingUp size={14} /> Progress you control</span><span><ShieldCheck size={14} /> Private workspace</span></div>
    </main>
  );
}
