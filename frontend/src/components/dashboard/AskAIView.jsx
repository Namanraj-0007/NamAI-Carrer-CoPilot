import React, { useState, useRef, useEffect } from 'react';
import { useAnalysis } from '../../store/useAnalysis';
import { createCopilotConversation, deleteCopilotConversation, getCopilotConversations, sendChatMessage } from '../../services/api';
import {
  BotMessageSquare,
  Send,
  User,
  Sparkles,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  FileText,
  UserRound,
  Plus,
  History,
  X,
} from 'lucide-react';

const SUGGESTED_PROMPTS = [
  "Help me compare my experience with a role I’m considering.",
  "How could I make this resume bullet clearer?",
  "What should I practice before my next interview?",
  "Help me plan a learning goal from my skill gaps."
];

function FormattedResponse({ text }) {
  if (!text) return null;
  const lines = text.split('\n');

  return (
    <div className="space-y-2 text-xs leading-relaxed font-sans">
      {lines.map((line, lIdx) => {
        if (!line.trim()) return <div key={lIdx} className="h-1" />;

        // Heading ###
        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          return (
            <h4 key={lIdx} className="font-display font-bold text-brand-text text-sm mt-3 mb-1 text-brand-cyan">
              {line.replace(/^#+\s*/, '')}
            </h4>
          );
        }

        // Bullet line
        const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ') || /^\d+\.\s/.test(line.trim());
        const cleanLine = isBullet ? line.trim().replace(/^[-*]\s+|\d+\.\s+/, '') : line;

        // Parse **bold** parts
        const parts = cleanLine.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

        const rendered = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-bold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code key={pIdx} className="px-1.5 py-0.5 rounded bg-[#161615] text-brand-cyan font-mono text-[11px] border border-[#2C2B28]">
                {part.slice(1, -1)}
              </code>
            );
          }
          return part;
        });

        if (isBullet) {
          return (
            <div key={lIdx} className="flex items-start gap-2 pl-2">
              <span className="text-brand-purple mt-1">•</span>
              <span>{rendered}</span>
            </div>
          );
        }

        return <p key={lIdx} className="text-brand-text/90">{rendered}</p>;
      })}
    </div>
  );
}

export default function AskAIView({ setActiveTab, compact = false, onClose }) {
  const { state, dispatch } = useAnalysis();
  const analysis = state.analysis;
  const welcomeMessage = (profile = analysis) => ({
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    content: profile ? `### Career copilot\n\nI can use the saved analysis for **${profile.candidate_name || 'your profile'}** as context. Ask about a specific experience, a job description, or an interview topic.` : '### Career copilot\n\nAsk a career question, or analyze a resume first to add profile context.',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });

  const [messages, setMessages] = useState(() => state.copilotMessages?.length ? state.copilotMessages : [welcomeMessage()]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversationLoading, setConversationLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [conversationError, setConversationError] = useState('');
  const [lastFailed, setLastFailed] = useState(null);
  const [targetRole, setTargetRole] = useState(state.userProfile?.targetRole || '');
  const [jobDescription, setJobDescription] = useState('');
  const [showTarget, setShowTarget] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const saved = await getCopilotConversations();
        if (!active) return;
        let current = saved[0];
        if (!current && state.copilotMessages?.some((message) => message.role === 'user')) {
          current = await createCopilotConversation({ messages: state.copilotMessages.filter((message) => ['user', 'assistant'].includes(message.role) && !String(message.id).startsWith('welcome-')) });
          saved.unshift(current);
        }
        if (!current) { current = await createCopilotConversation(); saved.unshift(current); }
        if (active) {
          setConversations(saved);
          setConversationId(current.id);
          setMessages(current.messages?.length ? current.messages : [welcomeMessage()]);
        }
      } catch (error) {
        if (active) setConversationError(error.response?.data?.error || 'Could not load saved conversations.');
      } finally { if (active) setConversationLoading(false); }
    };
    load();
    return () => { active = false; };
  // Load the user's saved conversations once when this workspace view mounts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    dispatch({ type: 'SET_COPILOT_MESSAGES', payload: messages });
  }, [dispatch, messages]);

  const handleSend = async (messageText, retry = false) => {
    const textToSend = messageText || input;
    if (!textToSend || !textToSend.trim() || loading || conversationLoading) return;

    if (!retry) {
      const userMsg = { id: `user-${Date.now()}`, role: 'user', content: textToSend.trim(), timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      setMessages((prev) => [...prev, userMsg]);
    }
    setInput('');
    setLoading(true);
    setLastFailed(null);

    try {
      const response = await sendChatMessage(textToSend.trim(), analysis || undefined, conversationId, { jobTitle: targetRole, jobDescription });

      const aiMsg = {
        id: `${response.requestId || `ai-${Date.now()}`}-assistant`,
        role: 'assistant',
        content: response.content,
        source: response.source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, aiMsg]);
      setConversations((prev) => prev.map((item) => item.id === conversationId ? { ...item, title: item.title === 'New conversation' ? textToSend.trim().slice(0, 80) : item.title, updatedAt: Date.now() } : item));
      getCopilotConversations().then(setConversations).catch(() => {});
    } catch (err) {
      setLastFailed({ text: textToSend.trim(), message: err.response?.data?.error || 'Copilot could not complete this request. Check your connection and retry.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleNewConversation = async () => {
    setConversationError('');
    try {
      const conversation = await createCopilotConversation();
      setConversations((prev) => [conversation, ...prev]);
      setConversationId(conversation.id);
      setMessages([welcomeMessage()]);
      setLastFailed(null);
    } catch (error) { setConversationError(error.response?.data?.error || 'Could not start a new conversation.'); }
  };

  const handleDeleteConversation = async (id) => {
    try {
      await deleteCopilotConversation(id);
      const remaining = conversations.filter((item) => item.id !== id);
      setConversations(remaining);
      if (id === conversationId) {
        const next = remaining[0] || await createCopilotConversation();
        if (!remaining.length) setConversations([next]);
        setConversationId(next.id);
        setMessages(next.messages?.length ? next.messages : [welcomeMessage()]);
      }
    } catch (error) { setConversationError(error.response?.data?.error || 'Could not delete this conversation.'); }
  };

  const handleSelectConversation = (conversation) => {
    setConversationId(conversation.id);
    setMessages(conversation.messages?.length ? conversation.messages : [welcomeMessage()]);
    setLastFailed(null);
  };

  return (
    <div className={compact ? 'copilot-compact-shell' : 'copilot-page-shell'}>
      {!compact && <aside className="copilot-history-sidebar">
        <button type="button" onClick={handleNewConversation} disabled={conversationLoading} className="w-full border border-[#BEA483] px-3 py-2.5 text-left text-xs font-semibold text-brand-text transition-colors hover:bg-[#272623] disabled:opacity-50">+ New conversation</button>
        <p className="mt-7 px-1 font-mono text-[9px] uppercase tracking-[.15em] text-brand-subtle">Conversations</p>
        <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">{conversations.map((conversation) => <div key={conversation.id} className={`flex items-center gap-1 border-l-2 px-2 py-2 ${conversation.id === conversationId ? 'border-brand-purple bg-[#272623]' : 'border-transparent'}`}><button type="button" onClick={() => handleSelectConversation(conversation)} className="min-w-0 flex-1 truncate text-left text-xs text-brand-text">{conversation.title}</button><button type="button" onClick={() => handleDeleteConversation(conversation.id)} aria-label={`Delete ${conversation.title}`} className="p-1 text-brand-subtle hover:text-red-400"><Trash2 size={12} /></button></div>)}</div>
        <div className="mt-8 border-t border-brand-border pt-4"><p className="data-label">Resume context</p><p className="mt-2 text-xs leading-relaxed text-brand-muted">{analysis ? `Using ${analysis.candidate_name || 'your resume'} analysis` : 'No resume attached. Analyze a resume to add context.'}</p></div>
      </aside>}
      <section className={compact ? 'copilot-compact-content' : 'copilot-page-content'}>
      <div className={`copilot-chat-header ${compact ? 'is-compact' : ''}`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-purple/10 border border-brand-purple/30 text-brand-purple flex items-center justify-center">
            <BotMessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-sm font-bold text-brand-text">
                Career copilot
              </h3>
            </div>
            <p className="text-[11px] text-brand-muted">
              {analysis ? `Resume context attached · ${analysis.candidate_name || 'your profile'}` : 'No resume context attached'}
            </p>
          </div>
        </div>

        {compact ? <div className="flex items-center gap-1">
          <button type="button" onClick={() => setHistoryOpen((open) => !open)} aria-expanded={historyOpen} aria-label="Conversation history" title="Conversation history" className="workspace-icon-button"><History size={15} /></button>
          <button type="button" onClick={handleNewConversation} disabled={conversationLoading} aria-label="New conversation" title="New conversation" className="workspace-icon-button"><Plus size={16} /></button>
          <button type="button" onClick={onClose} aria-label="Close Copilot" title="Close Copilot" className="workspace-icon-button"><X size={16} /></button>
          {historyOpen && <div className="copilot-history-popover"><p>Conversations</p>{conversations.length ? conversations.map((conversation) => <div key={conversation.id} className={conversation.id === conversationId ? 'is-current' : ''}><button type="button" onClick={() => { handleSelectConversation(conversation); setHistoryOpen(false); }}>{conversation.title}</button><button type="button" onClick={() => handleDeleteConversation(conversation.id)} aria-label={`Delete ${conversation.title}`}><Trash2 size={13} /></button></div>) : <small>No saved conversations.</small>}</div>}
        </div> : <div className="flex items-center gap-2">
          <button type="button" onClick={() => setActiveTab?.('cover-letter')} className="hidden items-center gap-1.5 border border-brand-border px-2.5 py-2 text-[10px] text-brand-muted hover:border-brand-purple hover:text-brand-text sm:inline-flex"><FileText size={13} />Draft letter</button>
          <button type="button" onClick={() => setActiveTab?.('interview')} className="hidden items-center gap-1.5 border border-brand-border px-2.5 py-2 text-[10px] text-brand-muted hover:border-brand-purple hover:text-brand-text sm:inline-flex"><UserRound size={13} />Practice</button>
          <button type="button" onClick={() => setShowTarget((value) => !value)} aria-expanded={showTarget} className="border border-brand-border px-2.5 py-2 text-[10px] text-brand-muted hover:text-brand-text">{showTarget ? 'Hide target role' : 'Add target role'}</button>
        </div>}
      </div>

      {/* Messages Scroll Area */}
      <div className={`copilot-messages ${compact ? 'is-compact' : ''}`}>
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3.5 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
            >
              <div className={`
                w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-sm
                ${isUser ? 'bg-brand-purple text-[#111110]' : 'bg-[#22211F] border border-[#2C2B28] text-brand-cyan'}
              `}>
                {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              </div>

              <div className={`
                rounded-2xl p-4 relative group space-y-2
                ${isUser ? 'bg-[#272623] border border-[#393732] text-brand-text' : 'bg-transparent text-brand-text'}
              `}>
                {msg.source === 'local_template' && <p className="mb-2 font-mono text-[9px] uppercase tracking-wider text-brand-warning">Local template response</p>}
                {isUser ? (
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <FormattedResponse text={msg.content} />
                )}

                <div className="flex items-center justify-between pt-1 text-[10px] opacity-60">
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-brand-cyan flex items-center gap-1"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {lastFailed && <div role="alert" className="ml-11 max-w-xl border border-[#7C4242] bg-[#281819] p-3 text-xs text-[#E7B5AD]"><p>{lastFailed.message}</p><button type="button" onClick={() => handleSend(lastFailed.text, true)} disabled={loading} className="mt-2 inline-flex items-center gap-1 font-semibold underline disabled:opacity-50"><RefreshCw size={12} /> Retry request</button></div>}

        {loading && (
          <div className="flex items-start gap-3.5 max-w-md">
            <div className="w-8 h-8 rounded-xl bg-[#22211F] border border-[#2C2B28] text-brand-cyan flex items-center justify-center">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-[#161615] border border-[#2C2B28] rounded-2xl p-4 text-xs text-brand-muted flex items-center gap-2 font-mono">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-purple" />
              <span>Copilot is preparing a response…</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompt Pills */}
      <div className={`copilot-suggestions ${compact ? 'is-compact' : ''}`}>
            <span className="text-[10px] font-semibold text-brand-subtle uppercase flex-shrink-0">Prompts:</span>
        {SUGGESTED_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            disabled={loading}
            className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#22211F] hover:bg-[#272623] text-brand-muted hover:text-brand-cyan border border-[#2C2B28] flex-shrink-0 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {compact && <button type="button" className="self-start px-4 py-2 text-xs text-brand-purple" aria-expanded={showTarget} onClick={() => setShowTarget(value => !value)}>{showTarget ? 'Hide target' : 'Set target role and job description'}</button>}
      {showTarget && <div className="grid gap-2 border-t border-[#2C2B28] bg-[#161615] p-4 sm:grid-cols-2"><label className="text-[10px] text-brand-muted">Target role<input value={targetRole} onChange={(event) => setTargetRole(event.target.value)} maxLength={160} placeholder="e.g. Frontend Engineer" className="mt-1 w-full border border-[#2C2B28] bg-[#22211F] px-3 py-2 text-xs text-brand-text" /></label><label className="text-[10px] text-brand-muted">Job description (optional)<textarea value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} maxLength={3000} rows={2} placeholder="Paste the relevant requirements" className="mt-1 w-full resize-y border border-[#2C2B28] bg-[#22211F] px-3 py-2 text-xs text-brand-text" /></label></div>}
      {conversationError && <p role="alert" className="border-t border-[#7C4242] bg-[#281819] px-4 py-2 text-xs text-[#E7B5AD]">{conversationError} <button type="button" className="underline" onClick={() => { setConversationError(''); setReload(value => value + 1); }}>Reload history</button></p>}

      {/* Input Box Footer */}
      <div className={`copilot-composer ${compact ? 'is-compact' : ''}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about resume bullet rewrites, technical interview prep, or career strategies..."
            disabled={loading || conversationLoading || !conversationId}
            className="w-full rounded-2xl bg-[#22211F] border border-[#2C2B28] px-4 py-3 text-xs text-brand-text focus:outline-none focus:border-brand-purple pr-12 placeholder:text-brand-subtle"
          />
          <button
            type="submit"
            disabled={loading || conversationLoading || !conversationId || !input.trim()}
            className="absolute right-2 p-2 rounded-xl bg-brand-purple hover:bg-brand-purpleHover text-[#111110] disabled:opacity-40 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
      </section>
    </div>
  );
}
