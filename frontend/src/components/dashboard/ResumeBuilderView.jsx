import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { improveBullet, generateSummary } from '../../services/api';
import {
  FileEdit,
  Printer,
  Plus,
  Trash2,
  Eye,
  Check,
  FolderPlus,
  Wand2,
} from 'lucide-react';

export default function ResumeBuilderView() {
  const { state, dispatch } = useAnalysis();
  const resume = state.resumeBuilderData;

  const [activeTab, setActiveTab] = useState('editor'); // 'editor', 'preview'
  const [template, setTemplate] = useState(resume.template || 'modern');
  const [improvingBulletId, setImprovingBulletId] = useState(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [saveNotice, setSaveNotice] = useState(false);

  const updateResume = (updates) => {
    dispatch({
      type: 'UPDATE_RESUME_BUILDER',
      payload: updates
    });
  };

  const handlePersonalInfoChange = (field, value) => {
    updateResume({
      personalInfo: {
        ...resume.personalInfo,
        [field]: value
      }
    });
  };

  const handleGenerateSummary = async () => {
    setGeneratingSummary(true);
    try {
      const res = await generateSummary({
        skills: resume.skills,
        experienceLevel: state.analysis?.experience_level || 'Senior',
        domain: state.analysis?.domain || 'Full Stack Development',
        targetRole: resume.personalInfo.title || 'Senior Software Engineer'
      });
      if (res && res.summary) {
        updateResume({ summary: res.summary });
      }
    } catch (err) {
      if (err.response?.data?.error) err.message = err.response.data.error;
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleImproveBullet = async (expId, bulletIdx, bulletText) => {
    const key = `${expId}-${bulletIdx}`;
    setImprovingBulletId(key);
    try {
      const res = await improveBullet({
        bullet: bulletText,
        targetRole: resume.personalInfo.title || 'Software Engineer'
      });
      if (res && res.result?.improved) {
        const updatedExp = resume.experience.map((exp) => {
          if (exp.id === expId) {
            const newBullets = [...exp.bullets];
            newBullets[bulletIdx] = res.result.improved;
            return { ...exp, bullets: newBullets };
          }
          return exp;
        });
        updateResume({ experience: updatedExp });
      }
    } catch (err) {
      if (err.response?.data?.error) err.message = err.response.data.error;
    } finally {
      setImprovingBulletId(null);
    }
  };

  const handleAddExperience = () => {
    const newExp = {
      id: `exp-${Date.now()}`,
      title: 'Software Engineer',
      company: 'Company Name',
      location: 'City, State / Remote',
      startDate: '2023',
      endDate: 'Present',
      bullets: [
        'Architected and deployed scalable web services, increasing system performance by 30%.'
      ]
    };
    updateResume({ experience: [newExp, ...resume.experience] });
  };

  const handleDeleteExperience = (expId) => {
    updateResume({ experience: resume.experience.filter(e => e.id !== expId) });
  };

  const handleUpdateExperience = (expId, field, val) => {
    const updated = resume.experience.map(e => e.id === expId ? { ...e, [field]: val } : e);
    updateResume({ experience: updated });
  };

  const handleAddBullet = (expId) => {
    const updated = resume.experience.map(e => {
      if (e.id === expId) {
        return { ...e, bullets: [...e.bullets, 'Delivered high-impact product feature with measurable user adoption.'] };
      }
      return e;
    });
    updateResume({ experience: updated });
  };

  const handleDeleteBullet = (expId, bIdx) => {
    const updated = resume.experience.map(e => {
      if (e.id === expId) {
        return { ...e, bullets: e.bullets.filter((_, idx) => idx !== bIdx) };
      }
      return e;
    });
    updateResume({ experience: updated });
  };

  const handleAddSkill = (e) => {
    if (e.key === 'Enter' && newSkillInput.trim()) {
      e.preventDefault();
      if (!resume.skills.includes(newSkillInput.trim())) {
        updateResume({ skills: [...resume.skills, newSkillInput.trim()] });
      }
      setNewSkillInput('');
    }
  };

  const handleDeleteSkill = (skillToDelete) => {
    updateResume({ skills: resume.skills.filter(s => s !== skillToDelete) });
  };

  const handleSaveVersion = () => {
    const versionItem = {
      id: `ver-${Date.now()}`,
      name: `${resume.personalInfo.fullName} - ${template.toUpperCase()} (${new Date().toLocaleDateString()})`,
      template,
      data: JSON.parse(JSON.stringify(resume)),
      date: new Date().toLocaleDateString()
    };
    dispatch({ type: 'SAVE_RESUME_VERSION', payload: versionItem });
    setSaveNotice(true);
    setTimeout(() => setSaveNotice(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Top Header & Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2C2B28] pb-6">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
            <FileEdit className="w-6 h-6 text-brand-purple" />
            AI Resume Builder & ATS Styler
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Build ATS-compliant resumes with real-time AI bullet enhancement and multiple styling templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Template Selector */}
          <div className="flex items-center rounded-xl bg-[#161615] border border-[#2C2B28] p-1">
            {['modern', 'minimal', 'executive'].map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTemplate(t);
                  updateResume({ template: t });
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                  template === t
                    ? 'bg-brand-purple text-[#111110] shadow-sm'
                    : 'text-brand-muted hover:text-brand-text'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            onClick={handleSaveVersion}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22211F] hover:bg-[#272623] text-brand-text text-xs font-semibold border border-[#2C2B28] transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5 text-brand-cyan" />
            <span>Save Version</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-lg shadow-brand-purple/20 transition-all hover:-translate-y-0.5 print-keep"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export / Print PDF</span>
          </button>
        </div>
      </div>

      {saveNotice && (
        <div className="p-3.5 rounded-2xl bg-brand-success/10 border border-brand-success/20 text-brand-success text-xs flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Resume version snapshot saved to your local portfolio!</span>
        </div>
      )}

      {/* View Switcher on Small Screens */}
      <div className="flex lg:hidden items-center rounded-xl bg-[#161615] border border-[#2C2B28] p-1">
        <button
          onClick={() => setActiveTab('editor')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg ${activeTab === 'editor' ? 'bg-brand-purple text-[#111110]' : 'text-brand-muted'}`}
        >
          Resume Editor
        </button>
        <button
          onClick={() => setActiveTab('preview')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg ${activeTab === 'preview' ? 'bg-brand-purple text-[#111110]' : 'text-brand-muted'}`}
        >
          Live Preview
        </button>
      </div>

      {/* Main Two-Column Layout (Editor Left, Live Preview Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: EDITABLE SECTIONS */}
        <div className={`lg:col-span-6 space-y-6 ${activeTab === 'preview' ? 'hidden lg:block' : ''}`}>
          {/* Section 1: Contact Information */}
          <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple flex items-center gap-2">
              <span>Personal & Contact Info</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-brand-muted font-medium">Full Name</label>
                <input
                  type="text"
                  value={resume.personalInfo.fullName}
                  onChange={(e) => handlePersonalInfoChange('fullName', e.target.value)}
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-muted font-medium">Professional Title</label>
                <input
                  type="text"
                  value={resume.personalInfo.title}
                  onChange={(e) => handlePersonalInfoChange('title', e.target.value)}
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-muted font-medium">Email Address</label>
                <input
                  type="email"
                  value={resume.personalInfo.email}
                  onChange={(e) => handlePersonalInfoChange('email', e.target.value)}
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-muted font-medium">Phone</label>
                <input
                  type="text"
                  value={resume.personalInfo.phone}
                  onChange={(e) => handlePersonalInfoChange('phone', e.target.value)}
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-muted font-medium">Location</label>
                <input
                  type="text"
                  value={resume.personalInfo.location}
                  onChange={(e) => handlePersonalInfoChange('location', e.target.value)}
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-brand-muted font-medium">Portfolio / Website</label>
                <input
                  type="text"
                  value={resume.personalInfo.website}
                  onChange={(e) => handlePersonalInfoChange('website', e.target.value)}
                  className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Professional Summary with AI Generate */}
          <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple">
                Professional Summary
              </h3>
              <button
                type="button"
                onClick={handleGenerateSummary}
                disabled={generatingSummary}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple border border-brand-purple/30 transition-colors disabled:opacity-50"
              >
                <Wand2 className={`w-3.5 h-3.5 ${generatingSummary ? 'animate-spin' : ''}`} />
                <span>{generatingSummary ? 'Optimizing...' : 'AI Rewrite Summary'}</span>
              </button>
            </div>
            <textarea
              rows={4}
              value={resume.summary}
              onChange={(e) => updateResume({ summary: e.target.value })}
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] p-3.5 text-xs text-brand-text focus:outline-none focus:border-brand-purple leading-relaxed"
            />
          </div>

          {/* Section 3: Technical Skills */}
          <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple">
                Technical Skills
              </h3>
              <span className="text-xs text-brand-muted font-mono">{resume.skills.length} Skills</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {resume.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161615] border border-[#2C2B28] text-xs text-brand-text group"
                >
                  <span>{skill}</span>
                  <button
                    onClick={() => handleDeleteSkill(skill)}
                    className="text-brand-subtle hover:text-red-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <input
              type="text"
              value={newSkillInput}
              onChange={(e) => setNewSkillInput(e.target.value)}
              onKeyDown={handleAddSkill}
              placeholder="Type a skill and press Enter to add..."
              className="w-full rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
            />
          </div>

          {/* Section 4: Work Experience with AI Bullet Rewriter */}
          <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-brand-purple">
                Professional Experience
              </h3>
              <button
                type="button"
                onClick={handleAddExperience}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-cyan hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Position</span>
              </button>
            </div>

            <div className="space-y-6">
              {resume.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="p-5 rounded-2xl bg-[#161615] border border-[#2C2B28] space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#2C2B28] pb-3">
                    <div className="grid grid-cols-2 gap-2 flex-1 mr-3">
                      <input
                        type="text"
                        value={exp.title}
                        onChange={(e) => handleUpdateExperience(exp.id, 'title', e.target.value)}
                        placeholder="Job Title"
                        className="rounded-lg bg-[#22211F] border border-[#2C2B28] px-2.5 py-1 text-xs font-bold text-brand-text"
                      />
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => handleUpdateExperience(exp.id, 'company', e.target.value)}
                        placeholder="Company"
                        className="rounded-lg bg-[#22211F] border border-[#2C2B28] px-2.5 py-1 text-xs text-brand-text"
                      />
                    </div>
                    <button
                      onClick={() => handleDeleteExperience(exp.id)}
                      className="text-brand-subtle hover:text-red-400 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Bullet points list */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-bold text-brand-subtle uppercase">
                      Achievement Bullets:
                    </div>
                    {exp.bullets.map((bullet, bIdx) => {
                      const isImproving = improvingBulletId === `${exp.id}-${bIdx}`;
                      return (
                        <div key={bIdx} className="space-y-1.5 p-3 rounded-xl bg-[#22211F] border border-[#2C2B28]">
                          <textarea
                            rows={2}
                            value={bullet}
                            onChange={(e) => {
                              const updated = resume.experience.map(item => {
                                if (item.id === exp.id) {
                                  const nb = [...item.bullets];
                                  nb[bIdx] = e.target.value;
                                  return { ...item, bullets: nb };
                                }
                                return item;
                              });
                              updateResume({ experience: updated });
                            }}
                            className="w-full bg-transparent text-xs text-brand-text font-mono focus:outline-none resize-none"
                          />
                          <div className="flex items-center justify-between pt-1 border-t border-[#2C2B28]/60 text-[10px]">
                            <button
                              type="button"
                              onClick={() => handleImproveBullet(exp.id, bIdx, bullet)}
                              disabled={isImproving}
                              className="inline-flex items-center gap-1 font-bold text-brand-purple hover:text-brand-cyan transition-colors"
                            >
                              <Wand2 className={`w-3 h-3 ${isImproving ? 'animate-spin' : ''}`} />
                              <span>{isImproving ? 'Enhancing STAR...' : 'AI Enhance with Metrics'}</span>
                            </button>
                            <button
                              onClick={() => handleDeleteBullet(exp.id, bIdx)}
                              className="text-brand-subtle hover:text-red-400"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleAddBullet(exp.id)}
                      className="text-xs text-brand-cyan hover:underline inline-flex items-center gap-1 pt-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add bullet point</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE ATS RESUME PREVIEW */}
        <div className={`lg:col-span-6 ${activeTab === 'editor' ? 'hidden lg:block' : ''}`}>
          <div className="sticky top-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-brand-muted px-2">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-brand-cyan" />
                Live Preview ({template.toUpperCase()} Style)
              </span>
              <span className="text-[11px] font-mono text-brand-success">✓ Selectable & ATS Readable</span>
            </div>

            {/* Resume Sheet Container */}
            <div 
              id="printable-resume"
              className={`
                rounded-2xl p-8 sm:p-10 shadow-2xl transition-all border
                ${template === 'modern'
                  ? 'bg-white text-slate-900 border-slate-200'
                  : template === 'executive'
                  ? 'bg-white text-slate-900 border-slate-300 font-serif'
                  : 'bg-white text-slate-900 border-slate-200 font-sans'}
              `}
              style={{ minHeight: '800px' }}
            >
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4 mb-5 text-center">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">
                  {resume.personalInfo.fullName || 'YOUR NAME'}
                </h1>
                <p className="text-xs font-bold text-slate-700 tracking-wide mt-0.5">
                  {resume.personalInfo.title}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-600 mt-2 font-mono">
                  {resume.personalInfo.email && <span>{resume.personalInfo.email}</span>}
                  {resume.personalInfo.phone && <span>• {resume.personalInfo.phone}</span>}
                  {resume.personalInfo.location && <span>• {resume.personalInfo.location}</span>}
                  {resume.personalInfo.website && <span>• {resume.personalInfo.website}</span>}
                </div>
              </div>

              {/* Summary */}
              {resume.summary && (
                <div className="mb-5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 mb-2">
                    Professional Summary
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {resume.summary}
                  </p>
                </div>
              )}

              {/* Skills */}
              {resume.skills && resume.skills.length > 0 && (
                <div className="mb-5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 mb-2">
                    Core Technical Competencies
                  </h2>
                  <p className="text-xs text-slate-800 leading-relaxed font-medium">
                    {resume.skills.join('  •  ')}
                  </p>
                </div>
              )}

              {/* Work Experience */}
              <div className="mb-5">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 mb-3">
                  Professional Experience
                </h2>
                <div className="space-y-4">
                  {resume.experience.map((exp) => (
                    <div key={exp.id} className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs font-bold text-slate-900">
                        <span>{exp.title} — <span className="font-semibold text-slate-700">{exp.company}</span></span>
                        <span className="text-[11px] text-slate-600 font-normal">{exp.startDate} - {exp.endDate}</span>
                      </div>
                      <ul className="list-disc list-outside pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                        {exp.bullets.map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education */}
              {resume.education && resume.education.length > 0 && (
                <div className="mb-4">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1 mb-2">
                    Education & Credentials
                  </h2>
                  <div className="space-y-1">
                    {resume.education.map((edu) => (
                      <div key={edu.id} className="flex items-baseline justify-between text-xs text-slate-800">
                        <span className="font-bold">{edu.degree} — <span className="font-normal">{edu.institution}</span></span>
                        <span className="text-[11px] text-slate-600 font-mono">{edu.year}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
