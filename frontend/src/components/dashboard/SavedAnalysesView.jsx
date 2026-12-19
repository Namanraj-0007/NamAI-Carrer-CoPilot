import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, FileSearch, RotateCw } from 'lucide-react';
import { getResumeAnalyses } from '../../services/api';
import { useAnalysis } from '../../store/useAnalysis';

export default function SavedAnalysesView({ setActiveTab }) {
  const { dispatch } = useAnalysis();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setItems(await getResumeAnalyses()); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Saved analyses could not be loaded.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const restore = (item) => {
    dispatch({ type: 'ANALYSIS_SUCCESS', payload: item.analysis });
    setActiveTab('analyzer');
  };

  return <section className="workspace-page-section">
    <header className="workspace-page-header">
      <div><p className="eyebrow">Your work</p><h2>Saved analyses</h2><p>Resume reviews saved to your account.</p></div>
      <button type="button" onClick={load} disabled={loading} className="workspace-action" aria-label="Refresh saved analyses"><RotateCw size={15} />Refresh</button>
    </header>

    {error && <p role="alert" className="workspace-inline-error">{error}</p>}
    {loading ? <div className="workspace-empty-state">Loading saved analyses…</div> : items.length === 0 ? <div className="workspace-empty-state"><FileSearch size={20} /><p>No saved analyses yet.</p><button type="button" onClick={() => setActiveTab('analyzer')}>Analyze a resume <ArrowUpRight size={14} /></button></div> :
      <div className="saved-analysis-list" role="list">
        {items.map((item) => {
          const analysis = item.analysis || {};
          const date = new Date(item.createdAt);
          return <button type="button" key={item.id} role="listitem" onClick={() => restore(item)} className="saved-analysis-row">
            <span className="saved-analysis-icon"><FileSearch size={16} /></span>
            <span className="saved-analysis-main"><strong>{analysis.candidate_name || 'Resume analysis'}</strong><span>{(analysis.skills || []).slice(0, 5).join(' · ') || 'Skills unavailable'}</span></span>
            <span className="saved-analysis-date">{Number.isNaN(date.getTime()) ? 'Saved' : date.toLocaleDateString()}</span>
            <span className="saved-analysis-score">{analysis.resume_score == null ? '—' : `${analysis.resume_score}/100`}</span>
            <ArrowUpRight size={15} className="saved-analysis-arrow" />
          </button>;
        })}
      </div>}
  </section>;
}
