import React, { useState } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { generateInterviewQuestion, evaluateInterviewAnswer } from '../../services/api';
import {
  HelpCircle,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Award,
} from 'lucide-react';

export default function InterviewSimulatorView({ setActiveTab }) {
  const { state, dispatch } = useAnalysis();
  const defaultRole = state.analysis?.domain || state.userProfile?.targetRole || '';

  const [category, setCategory] = useState('technical'); // 'technical', 'behavioral', 'system_design'
  const [role, setRole] = useState(defaultRole);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [error, setError] = useState(null);

  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  const handleFetchNextQuestion = async (cat = category) => {
    if (!role.trim()) {
      setError('Choose a target role before requesting an interview question.');
      return;
    }
    setLoadingQuestion(true);
    setEvaluation(null);
    setError(null);
    try {
      const nextIdx = questionIndex + 1;
      setQuestionIndex(nextIdx);
      const res = await generateInterviewQuestion({
        role,
        category: cat,
        questionIndex: nextIdx
      });
      if (res && res.question) {
        setCurrentQuestion(res.question);
        setAnswer('');
      }
    } catch (err) {
      if (err.response?.data?.error) err.message = err.response.data.error;
      setError('Could not retrieve next question. Please try again.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  const handleEvaluate = async (e) => {
    if (e) e.preventDefault();
    if (!currentQuestion) {
      setError('Generate an interview question before submitting an answer.');
      return;
    }
    if (!answer.trim() || wordCount < 10) {
      setError('Please provide a substantive answer (at least 10 words) for evaluation.');
      return;
    }

    setEvaluating(true);
    setError(null);
    try {
      const res = await evaluateInterviewAnswer({
        question: currentQuestion.question,
        answer: answer.trim(),
        role,
        category
      });
      if (res && res.evaluation) {
        setEvaluation(res.evaluation);
        dispatch({
          type: 'ADD_INTERVIEW_SESSION',
          payload: {
            id: `interview-${Date.now()}`,
            question: currentQuestion.question,
            answer: answer.trim(),
            score: res.evaluation.overallScore,
            category,
            role,
            savedAt: Date.now(),
            date: new Date().toLocaleDateString()
          }
        });
      }
    } catch (err) {
      if (err.response?.data?.error) err.message = err.response.data.error;
      setError('Evaluation failed. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#2C2B28] pb-6">
        <div>
        <h2 className="font-display text-2xl font-extrabold text-brand-text flex items-center gap-2.5">
          <HelpCircle className="w-6 h-6 text-brand-purple" />
          Interview practice
        </h2>
        <p className="text-xs text-brand-muted mt-1">
          Practice technical, behavioral, and system design questions. Feedback is generated from the response you submit.
        </p>
        </div>
        <button type="button" onClick={() => setActiveTab?.('ask-ai')} className="shrink-0 text-xs text-brand-purple hover:text-brand-cyan">Back to Copilot</button>
      </div>

      {/* Simulator Category Controls */}
      <div className="glass-card rounded-3xl p-6 border border-[#2C2B28] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'technical', label: 'Technical Screening' },
            { id: 'behavioral', label: 'STAR Behavioral' },
            { id: 'system_design', label: 'System Design' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setCategory(cat.id);
                handleFetchNextQuestion(cat.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                category === cat.id
                  ? 'bg-brand-purple text-[#111110] border-brand-purple shadow-md shadow-brand-purple/20'
                  : 'bg-[#161615] text-brand-muted border-[#2C2B28] hover:text-brand-text'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Target role (for example, Product Designer)"
            aria-label="Target role"
            className="rounded-xl bg-[#161615] border border-[#2C2B28] px-3.5 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-purple"
          />

          <button
            onClick={() => handleFetchNextQuestion()}
            disabled={loadingQuestion}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22211F] hover:bg-[#272623] text-xs font-semibold text-brand-cyan border border-[#2C2B28] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingQuestion ? 'animate-spin' : ''}`} />
            <span>{currentQuestion ? 'Next question' : 'Generate question'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Question Prompt & Answer Textarea */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-5">
            {/* Question Banner */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-brand-purple uppercase tracking-wider">
                  {currentQuestion ? `Question #${currentQuestion.questionNumber || questionIndex + 1} • ${category.toUpperCase()}` : 'QUESTION WORKSPACE'}
                </span>
                <span className="text-[11px] text-brand-muted">Targeting {role}</span>
              </div>

              <h3 className="font-display text-lg font-semibold text-brand-text leading-snug">
                {currentQuestion ? currentQuestion.question : 'Choose an interview type and target role, then generate your first question.'}
              </h3>

              {currentQuestion?.focusAreas && (
                <div className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28] text-xs text-brand-muted">
                  <span className="text-brand-cyan font-semibold">Key Topics Evaluated: </span>
                  {currentQuestion.focusAreas}
                </div>
              )}
            </div>

            {/* Answer Input */}
            <form onSubmit={handleEvaluate} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-brand-muted">
                  <label className="font-medium">Your Response</label>
                  <span className="font-mono text-[11px]">{wordCount} words</span>
                </div>

                <textarea
                  rows={8}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={!currentQuestion || evaluating}
                  placeholder="Type your answer here. For behavioral questions, use the STAR format (Situation, Task, Action, Result). For technical questions, state trade-offs and concrete examples..."
                  className="w-full rounded-2xl bg-[#161615] border border-[#2C2B28] p-4 text-xs text-brand-text leading-relaxed focus:outline-none focus:border-brand-purple font-sans"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-brand-subtle">
                  Evaluated on Relevance, Clarity, Correctness & Completeness
                </span>

                <button
                  type="submit"
                  disabled={!currentQuestion || evaluating || wordCount < 10}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] text-xs font-bold shadow-lg shadow-brand-purple/20 transition-all disabled:opacity-50"
                >
                  {evaluating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Grading Response...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Submit for AI Evaluation</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: AI Rubric Evaluation */}
        <div className="lg:col-span-5 space-y-6">
          {evaluation ? (
            <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#2C2B28] space-y-6 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-[#2C2B28] pb-4">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-brand-purple tracking-wider">
                    Bar Raiser Evaluation
                  </span>
                  <h4 className="text-base font-bold text-brand-text">Overall Performance</h4>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-brand-purple/10 border border-brand-purple/30 text-brand-purple flex items-center justify-center font-mono text-2xl font-black">
                  {evaluation.overallScore}
                </div>
              </div>

              {/* 4 Metrics Matrix */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28]">
                  <div className="text-[11px] text-brand-muted">Relevance</div>
                  <div className="text-base font-mono font-bold text-brand-text mt-0.5">
                  {evaluation.metrics?.relevance ?? '—'}{evaluation.metrics?.relevance != null ? '%' : ''}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28]">
                  <div className="text-[11px] text-brand-muted">Clarity</div>
                  <div className="text-base font-mono font-bold text-brand-text mt-0.5">
                    {evaluation.metrics?.clarity ?? '—'}{evaluation.metrics?.clarity != null ? '%' : ''}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28]">
                  <div className="text-[11px] text-brand-muted">Technical Correctness</div>
                  <div className="text-base font-mono font-bold text-brand-text mt-0.5">
                    {evaluation.metrics?.technicalCorrectness ?? '—'}{evaluation.metrics?.technicalCorrectness != null ? '%' : ''}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#161615] border border-[#2C2B28]">
                  <div className="text-[11px] text-brand-muted">Completeness</div>
                  <div className="text-base font-mono font-bold text-brand-text mt-0.5">
                    {evaluation.metrics?.completeness ?? '—'}{evaluation.metrics?.completeness != null ? '%' : ''}
                  </div>
                </div>
              </div>

              {/* Strengths */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-brand-success flex items-center gap-1.5 uppercase">
                  <CheckCircle2 className="w-4 h-4" />
                  What Went Well
                </span>
                <ul className="space-y-1 text-xs text-brand-muted leading-relaxed">
                  {(evaluation.strengths || []).map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-brand-success mt-0.5">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Areas to Improve */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-brand-warning flex items-center gap-1.5 uppercase">
                  <AlertTriangle className="w-4 h-4" />
                  Areas to Elevate
                </span>
                <ul className="space-y-1 text-xs text-brand-muted leading-relaxed">
                  {(evaluation.improvements || []).map((imp, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-brand-warning mt-0.5">•</span>
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Exemplary Model Answer */}
              {evaluation.modelAnswer && (
                <div className="p-4 rounded-2xl bg-brand-purple/10 border border-brand-purple/30 space-y-2">
                  <span className="text-xs font-bold text-brand-purple flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Model Answer Strategy
                  </span>
                  <p className="text-xs text-brand-text leading-relaxed">
                    {evaluation.modelAnswer}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center rounded-3xl border border-dashed border-[#2C2B28] bg-[#161615]/30 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#22211F] border border-[#2C2B28] text-brand-subtle flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-brand-text">Awaiting Response</h4>
              <p className="text-xs text-brand-muted max-w-xs">
                Type your answer on the left and submit to receive a diagnostic score across 4 hiring criteria.
              </p>
            </div>
          )}
        </div>
      </div>

      {state.interviewHistory?.length > 0 && <section className="border-t border-brand-border pt-7"><p className="eyebrow">Your practice history</p><h3 className="mt-2 font-display text-xl font-semibold">Previous attempts</h3><div className="mt-4 divide-y divide-brand-border border-y border-brand-border">{state.interviewHistory.slice(0, 5).map((attempt) => <div key={attempt.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium">{attempt.role} · {attempt.category}</p><p className="mt-1 max-w-3xl line-clamp-2 text-xs leading-relaxed text-brand-muted">{attempt.question}</p><p className="mt-1 text-[10px] text-brand-subtle">{attempt.date}</p></div><span className="font-mono text-xs text-brand-purple">{attempt.score == null ? '—' : `${attempt.score}/100`}</span></div>)}</div></section>}
    </div>
  );
}
