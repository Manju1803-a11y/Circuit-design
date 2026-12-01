import React, { useEffect, useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { apiClient } from '../api/client';

const PRESET_PROMPTS = [
  { label: 'Bottleneck Detection', type: 'bottleneck_detection', prompt: 'Identify active production bottlenecks and stages with highest rejection rates from live ERP data.' },
  { label: 'Material Demand Forecast', type: 'material_forecast', prompt: 'Analyze low stock alerts and current order backlog to recommend urgent material reorders.' },
  { label: 'Quality Defect Analysis', type: 'quality_defects', prompt: 'Summarize current QC inspection pass/fail metrics and recommend CAPA focus areas.' },
  { label: 'Executive P&L Summary', type: 'executive_summary', prompt: 'Generate an executive management summary covering order throughput, receivables, and profit risks.' },
];

export function AiAssistantPage() {
  const [prompt, setPrompt] = useState('');
  const [insightType, setInsightType] = useState('general_query');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [snapshot, setSnapshot] = useState<any>(null);

  useEffect(() => {
    apiClient.get('/ai/snapshot').then((r) => setSnapshot(r.data.data)).catch(() => {});
    apiClient.get('/ai/insights').then((r) => setHistory(r.data.data || [])).catch(() => {});
  }, []);

  const runAnalysis = async (customPrompt?: string, customType?: string) => {
    const q = customPrompt || prompt;
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await apiClient.post('/ai/query', {
        prompt: q,
        insightType: customType || insightType,
      });
      setResult(res.data.data);
      if (res.data.data.aiConfigured) {
        apiClient.get('/ai/insights').then((r) => setHistory(r.data.data || []));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis();
  };

  return (
    <div>
      <div className="mb-3">
        <h4 className="fw-bold mb-0 d-flex align-items-center gap-2"><Sparkles size={22} className="text-success" /> AI Operations Assistant</h4>
        <small className="text-muted">Grounded strictly in authorized live PostgreSQL ERP data via secure backend OpenAI integration</small>
      </div>

      <div className="erp-card p-3 mb-4">
        <div className="d-flex flex-wrap gap-2 mb-3">
          {PRESET_PROMPTS.map((p) => (
            <button
              key={p.type}
              type="button"
              className="btn btn-sm btn-outline-success"
              onClick={() => {
                setPrompt(p.prompt);
                setInsightType(p.type);
                runAnalysis(p.prompt, p.type);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="d-flex gap-2">
          <input
            className="form-control"
            placeholder="Ask the triVector assistant about sales pipeline, customer opportunities, project delivery, or service follow-ups..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn btn-pcb-primary d-flex align-items-center gap-1 px-4">
            <Send size={15} /> {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>
      </div>

      {result && (
        <div className={`erp-card p-3 mb-4 border-start border-4 ${result.aiConfigured ? 'border-success' : 'border-warning'}`}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="fw-bold mb-0">{result.title}</h6>
            <span className="badge bg-dark">{result.modelUsed || 'DB Metrics Fallback'}</span>
          </div>
          <p className="mb-2">{result.summary}</p>
          {result.recommendations?.length > 0 && (
            <ul className="mb-0 small">
              {result.recommendations.map((rec: string, i: number) => <li key={i}>{rec}</li>)}
            </ul>
          )}
        </div>
      )}

      {snapshot && (
        <div className="erp-card p-3 mb-4">
          <h6 className="fw-bold mb-2">Verified Live PostgreSQL Snapshot Sent to AI Context</h6>
          <div className="row g-2 small">
            <div className="col-md-3"><strong>Orders:</strong> {snapshot.orders?.total_orders} total / {snapshot.orders?.active_orders} active</div>
            <div className="col-md-3"><strong>Low Stock SKUs:</strong> {snapshot.lowStockAlerts?.length || 0}</div>
            <div className="col-md-3"><strong>Invoiced:</strong> ₹{Number(snapshot.finance?.total_invoiced || 0).toLocaleString()}</div>
            <div className="col-md-3"><strong>Receivables:</strong> ₹{Number(snapshot.finance?.total_receivables || 0).toLocaleString()}</div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="erp-card p-3">
          <h6 className="fw-bold mb-3">Saved AI Insights History</h6>
          {history.map((h) => (
            <div key={h.id} className="border-bottom py-2">
              <div className="fw-semibold small">{h.title} <span className="badge bg-secondary ms-1">{h.insight_type}</span></div>
              <div className="small text-muted">{h.summary}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
