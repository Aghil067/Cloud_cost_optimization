/**
 * Anomalies Page — Isolation Forest anomaly detection results
 * Shows anomalous resources with cost deviation analysis
 */
import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ScatterChart, Scatter
} from 'recharts';
import { AlertTriangle, Shield, TrendingUp, DollarSign, Eye, EyeOff } from 'lucide-react';
import { getAnomalies } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';

export default function Anomalies() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const { formatCurrency, currency } = useCurrency();

  useEffect(() => { loadAnomalies(); }, []);

  async function loadAnomalies() {
    try {
      setLoading(true);
      const res = await getAnomalies();
      if (res.success) setData(res);
      else setError(res.error);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><div className="spinner" /></div>;
  if (error) return <ErrorState message={error} onRetry={loadAnomalies} />;
  if (!data) return null;

  const { stats, top_anomalies } = data;
  const displayedAnomalies = showAll ? top_anomalies : top_anomalies?.slice(0, 10);

  // Anomaly cost chart
  const anomalyCostData = top_anomalies?.map(a => ({
    id: a.resource_id,
    cost: a.total_cost,
    score: Math.abs(a.anomaly_score || 0),
    cpu: a.cpu_usage,
    vm_type: a.vm_type,
    region: a.region,
  }));

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          Anomaly Detection
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          Isolation Forest identifies unusual cost patterns and spending anomalies
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
          Monetary anomaly values are displayed in {currency.code}.
        </p>
      </div>

      {/* Info Banner */}
      <div className="glass-card animate-fade-in-up" style={{
        padding: '16px 24px', marginBottom: 24,
        background: 'rgba(239, 68, 68, 0.1)',
        backdropFilter: 'blur(10px)',
        borderLeft: '3px solid #ef4444',
      }}>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 8 }}>
          <strong>What is Anomaly Detection?</strong> The Isolation Forest algorithm identifies resources with unusual cost patterns. These could be runaway costs due to misconfigurations, unexpected usage spikes, or resources that don't fit typical usage profiles. Anomalies have high deviation scores indicating they're statistically different from normal resources.
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          <strong>How to Use:</strong> Review anomalous resources with CRITICAL severity first. Investigate why they're expensive—they may need resizing, configuration fixes, or deletion.
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard icon={Shield} label="Total Resources" value={stats.total?.toLocaleString()} color="#3b82f6" delay="0s" />
        <StatCard icon={AlertTriangle} label="Anomalies Detected" value={stats.anomalies} color="#ef4444" delay="0.1s" />
        <StatCard icon={TrendingUp} label="Detection Rate" value={`${stats.percentage}%`} color="#f59e0b" delay="0.2s" />
        <StatCard icon={DollarSign} label="Normal Resources" value={stats.total - stats.anomalies} color="#10b981" delay="0.3s" />
      </div>

      {/* Alert Banner */}
      <div className="glass-card animate-fade-in-up" style={{
        padding: '16px 24px', marginBottom: 24, animationDelay: '0.4s', animationFillMode: 'both',
        borderLeft: '3px solid #ef4444',
        display: 'flex', alignItems: 'center', gap: 12,
        background: 'rgba(239, 68, 68, 0.1)',
        backdropFilter: 'blur(10px)',
      }}>
        <AlertTriangle size={20} color="#ef4444" />
        <div>
          <span style={{ fontWeight: 700, fontSize: 14 }}>
            {stats.anomalies} cost anomalies detected ({stats.percentage}% of resources)
          </span>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            These resources show unusual spending patterns that deviate from expected norms
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Cost by Anomaly */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.5s', animationFillMode: 'both' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DollarSign size={18} color="#ef4444" /> Anomalous Resource Costs
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            <strong>Top 15 Most Expensive Anomalies:</strong> Ranked by absolute spend. These are your highest-risk resources causing unexpected costs. Color intensity indicates severity: Red = Critical (highest anomaly score), Orange = High, Blue = Medium.
          </p>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={anomalyCostData?.slice(0, 15)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => formatCurrency(v, { maximumFractionDigits: 0 })} />
              <YAxis dataKey="id" type="category" width={70} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div style={{ background: 'rgba(17,24,39,0.95)', padding: '12px 16px', borderRadius: 8, border: '1px solid rgba(244,63,94,0.2)', fontSize: 12 }}>
                    <div style={{ fontWeight: 600 }}>{d.id} — {d.vm_type}</div>
                    <div>Cost: <b>{formatCurrency(d.cost, { maximumFractionDigits: 4 })}</b> | CPU: {d.cpu}%</div>
                    <div>Region: {d.region}</div>
                  </div>
                );
              }} />
              <Bar dataKey="cost" name="Total Cost" radius={[0, 6, 6, 0]} barSize={14}>
                {anomalyCostData?.slice(0, 15).map((_, i) => (
                  <Cell key={i} fill={i < 3 ? '#ef4444' : i < 7 ? '#f59e0b' : '#3b82f6'} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* CPU vs Cost Scatter for Anomalies */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.6s', animationFillMode: 'both' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="#f59e0b" /> CPU Usage vs Cost (Anomalies)
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            <strong>Cost Mismatch Pattern:</strong> Shows resources where cost doesn't match CPU utilization. Look for dots far from the trend: high CPU + low cost (underpriced), or low CPU + high cost (overprovisioned or misconfigured).
          </p>
          <ResponsiveContainer width="100%" height={320}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="cpu" name="CPU Usage" unit="%" tick={{ fontSize: 10, fill: '#64748b' }}
                label={{ value: 'CPU Usage (%)', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#94a3b8' }} />
              <YAxis dataKey="cost" name="Cost" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
                label={{ value: `Total Cost (${currency.code})`, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(244,63,94,0.2)', fontSize: 12 }}>
                    <div style={{ fontWeight: 600 }}>{d.id}</div>
                    <div>CPU: {d.cpu}% | Cost: {formatCurrency(d.cost, { maximumFractionDigits: 4 })}</div>
                  </div>
                );
              }} />
              <Scatter data={anomalyCostData} fill="#ef4444" fillOpacity={0.7} r={6} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Anomalies Table */}
      <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.7s', animationFillMode: 'both' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="#ef4444" /> Top Anomalous Resources
          </h3>
          <button className="btn-secondary" onClick={() => setShowAll(!showAll)} style={{ fontSize: 12, padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 6 }}>
            {showAll ? <><EyeOff size={12} /> Show Less</> : <><Eye size={12} /> Show All</>}
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            <strong>Understanding the Fields:</strong> Resource ID = cloud resource name, VM Type = instance size, CPU % & Memory % = current utilization, Total Cost = cumulative spend, Region = deployment location, Anomaly Score = deviation magnitude (0-1, higher = worse), Severity = CRITICAL (score &gt;0.3) = fix immediately, HIGH (0.15-0.3) = investigate soon, MEDIUM (below 0.15) = monitor.
          </p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>VM Type</th>
                <th>CPU %</th>
                <th>Memory %</th>
                <th>Total Cost</th>
                <th>Region</th>
                <th>Anomaly Score</th>
                <th>Severity</th>
              </tr>
            </thead>
            <tbody>
              {displayedAnomalies?.map((a, i) => {
                const severity = Math.abs(a.anomaly_score || 0) > 0.3 ? 'critical' : Math.abs(a.anomaly_score || 0) > 0.15 ? 'high' : 'medium';
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{a.resource_id}</td>
                    <td style={{ fontSize: 12 }}>{a.vm_type}</td>
                    <td style={{ fontSize: 12 }}>{a.cpu_usage?.toFixed(1)}%</td>
                    <td style={{ fontSize: 12 }}>{a.memory_usage?.toFixed(1)}%</td>
                    <td style={{ fontSize: 12, fontWeight: 700, color: '#ef4444' }}>{formatCurrency(a.total_cost, { maximumFractionDigits: 4 })}</td>
                    <td style={{ fontSize: 12 }}>{a.region}</td>
                    <td style={{ fontSize: 12 }}>{a.anomaly_score?.toFixed(4)}</td>
                    <td><span className={`badge badge-${severity}`}>{severity.toUpperCase()}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, delay }) {
  return (
    <div className="glass-card animate-fade-in-up" style={{ 
      padding: 20, 
      textAlign: 'center', 
      animationDelay: delay,
      animationFillMode: 'both',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(135deg, ${color}08 0%, transparent 100%)`,
        pointerEvents: 'none',
      }} />
      <Icon size={22} color={color} style={{ marginBottom: 8 }} />
      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 500, margin: '60px auto' }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Anomaly Data</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>{message}</p>
      <button className="btn-primary" onClick={onRetry}>Retry</button>
    </div>
  );
}
