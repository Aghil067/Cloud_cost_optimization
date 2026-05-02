/**
 * Reports Page - Comprehensive savings report with PDF export
 * Shows executive summary and downloadable report
 */
import { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import {
  BarChart3, Download, TrendingDown, DollarSign, Shield,
  CheckCircle2, Cpu, FileText
} from 'lucide-react';
import { getRecommendations, exportReport, getDashboard } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import generatePDFReport from '../utils/pdfExport';

const COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#0ea5e9'];

export default function Reports() {
  const [recData, setRecData] = useState(null);
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { formatCurrency, currency } = useCurrency();

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [recs, dash] = await Promise.all([
        getRecommendations().catch(() => null),
        getDashboard().catch(() => null),
      ]);
      if (recs?.success) setRecData(recs);
      if (dash?.success) setDashData(dash);
      if (!recs?.success && !dash?.success) setError('No data available');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  async function handleExport() {
    try {
      setLoading(true);
      const res = await exportReport();
      if (res.success && res.report) {
        generatePDFReport(res.report);
      } else {
        setError('Failed to generate report data');
      }
    } catch (err) {
      console.error('Export failed:', err);
      setError('Export failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><div className="spinner" /></div>;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const summary = recData?.summary;
  const stats = dashData?.stats;

  const savingsBreakdown = summary?.savings_by_type
    ? Object.entries(summary.savings_by_type)
      .map(([type, value]) => ({
        name: type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        value,
      }))
      .sort((a, b) => b.value - a.value)
    : [];

  return (
    <div>
      <div className="animate-fade-in-up" style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
            Optimization Report
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
            Executive summary of cloud cost optimization analysis
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
            Cost and savings amounts are shown in {currency.code}.
          </p>
        </div>
        <button className="btn-primary" onClick={handleExport} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={16} /> {loading ? 'Generating...' : 'Export as PDF'}
        </button>
      </div>

      <div className="glass-card animate-fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.1s', opacity: 0 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart3 size={22} color="#6366f1" /> Executive Summary
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20, marginBottom: 24 }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(168,85,247,0.05))',
            borderRadius: 16, padding: 24, border: '1px solid rgba(99,102,241,0.1)',
          }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Cost Comparison
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
              Compares current spend with projected spend after optimization.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Current Spend</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {formatCurrency(summary?.total_current_cost, { maximumFractionDigits: 2 })}
                </div>
              </div>
              <TrendingDown size={32} color="#10b981" style={{ margin: '0 16px' }} />
              <div>
                <div style={{ fontSize: 13, color: '#10b981', marginBottom: 4 }}>Optimized</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: '#10b981' }}>
                  {formatCurrency(summary?.optimized_cost, { maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <span style={{
                background: 'rgba(16,185,129,0.15)', color: '#10b981',
                padding: '6px 16px', borderRadius: 20, fontSize: 14, fontWeight: 700,
                border: '1px solid rgba(16,185,129,0.25)',
              }}>
                Save {formatCurrency(summary?.total_potential_savings, { maximumFractionDigits: 2 })} ({summary?.savings_percentage}%)
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <ReportStat icon={Cpu} label="Total Resources" value={stats?.total_resources?.toLocaleString() || '-'} color="#6366f1" />
            <ReportStat icon={DollarSign} label="Avg Cost/Resource" value={stats?.avg_cost ? formatCurrency(stats.avg_cost, { maximumFractionDigits: 4 }) : '-'} color="#f59e0b" />
            <ReportStat icon={Shield} label="Optimizable" value={`${recData?.resources_with_recommendations || 0}`} color="#f43f5e" />
            <ReportStat icon={CheckCircle2} label="Top Strategy" value={summary?.top_action?.replace(/_/g, ' ') || '-'} color="#10b981" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Savings by Strategy</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
              Highlights which recommendation groups deliver the highest savings.
            </p>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={savingsBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%"
                  outerRadius={90} innerRadius={45} paddingAngle={3} strokeWidth={0}>
                  {savingsBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                      {payload[0].name}: <b>{formatCurrency(payload[0].value, { maximumFractionDigits: 2 })}</b>
                    </div>
                  );
                }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Recommendation Counts</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
              Compares the savings contribution from each recommendation category.
            </p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={savingsBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })} />
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                      {payload[0].payload.name}: <b>{formatCurrency(payload[0].value, { maximumFractionDigits: 2 })}</b>
                    </div>
                  );
                }} />
                <Bar dataKey="value" name={`Savings (${currency.code})`} radius={[6, 6, 0, 0]} barSize={35}>
                  {savingsBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {dashData?.models?.trained && (
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.3s', opacity: 0 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="#a855f7" /> ML Model Performance
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            <ModelPerfCard
              title="Cost Predictor"
              metrics={[
                { label: 'R2 Score', value: dashData.models.regression?.r2_score },
                { label: 'Accuracy', value: `${dashData.models.regression?.accuracy_pct}%` },
                { label: 'MAE', value: formatCurrency(dashData.models.regression?.mae, { maximumFractionDigits: 4 }) },
              ]}
              color="#6366f1"
            />
            <ModelPerfCard
              title="K-Means Clusters"
              metrics={[
                { label: 'Clusters', value: dashData.models.clustering?.n_clusters },
                { label: 'Inertia', value: dashData.models.clustering?.inertia?.toFixed(0) },
                { label: 'Algorithm', value: 'K-Means' },
              ]}
              color="#10b981"
            />
            <ModelPerfCard
              title="Anomaly Detector"
              metrics={[
                { label: 'Anomalies', value: dashData.models.anomaly_detection?.anomalies_detected },
                { label: 'Rate', value: `${dashData.models.anomaly_detection?.anomaly_percentage}%` },
                { label: 'Algorithm', value: 'Isolation Forest' },
              ]}
              color="#f43f5e"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ReportStat({ icon: Icon, label, value, color }) {
  return (
    <div style={{
      padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 12,
      border: '1px solid rgba(255,255,255,0.04)',
    }}>
      <Icon size={16} color={color} style={{ marginBottom: 8 }} />
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function ModelPerfCard({ title, metrics, color }) {
  return (
    <div style={{
      padding: 20, borderRadius: 12,
      background: `rgba(${hexToRgb(color)}, 0.05)`,
      border: `1px solid rgba(${hexToRgb(color)}, 0.12)`,
    }}>
      <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color }}>{title}</h4>
      {metrics.map((m, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.label}</span>
          <span style={{ fontSize: 12, fontWeight: 600 }}>{m.value}</span>
        </div>
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 500, margin: '60px auto' }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Report Data</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>{message}</p>
      <button className="btn-primary" onClick={onRetry}>Retry</button>
    </div>
  );
}

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1], 16)}, ${parseInt(r[2], 16)}, ${parseInt(r[3], 16)}` : '99, 102, 241';
}
