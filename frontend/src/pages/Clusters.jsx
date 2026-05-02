/**
 * Clusters Page — K-Means cluster analysis visualization
 * Shows resource efficiency segmentation
 */
import { useState, useEffect } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts';
import { Network, Server, Cpu, DollarSign, AlertTriangle } from 'lucide-react';
import { getClusters } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';

const CLUSTER_COLORS = {
  idle: '#ef4444',
  overprovisioned: '#f59e0b',
  optimal: '#10b981',
  high_usage: '#3b82f6',
};

const CLUSTER_LABELS = {
  idle: 'Idle / Underutilized',
  overprovisioned: 'Over-Provisioned',
  optimal: 'Optimal Usage',
  high_usage: 'High Usage',
};

const CLUSTER_ICONS = {
  idle: '💤',
  overprovisioned: '⚠️',
  optimal: '✅',
  high_usage: '🔥',
};

export default function Clusters() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCluster, setSelectedCluster] = useState(null);
  const { formatCurrency, currency } = useCurrency();

  useEffect(() => { loadClusters(); }, []);

  async function loadClusters() {
    try {
      setLoading(true);
      const res = await getClusters();
      if (res.success) setData(res);
      else setError(res.error);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><div className="spinner" /></div>;
  if (error) return <ErrorState message={error} onRetry={loadClusters} />;
  if (!data) return null;

  const { cluster_info, data: resources } = data;

  // Prepare pie data
  const pieData = cluster_info.map(c => ({
    name: CLUSTER_LABELS[c.label] || c.label,
    value: c.count,
    color: CLUSTER_COLORS[c.label] || '#6366f1',
  }));

  // Scatter data by cluster
  const scatterByCluster = {};
  resources?.forEach(r => {
    const label = r.cluster_label || 'unknown';
    if (!scatterByCluster[label]) scatterByCluster[label] = [];
    scatterByCluster[label].push({
      cpu_usage: r.cpu_usage,
      cost_per_hour: r.cost_per_hour,
      memory_usage: r.memory_usage,
      vm_type: r.vm_type,
      resource_id: r.resource_id,
    });
  });

  // Filtered resources for selected cluster
  const filteredResources = selectedCluster
    ? resources?.filter(r => r.cluster_label === selectedCluster)
    : resources;

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          Resource Clusters
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          K-Means clustering analysis of resource efficiency
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
          Cost values are shown in {currency.code} for easier comparison.
        </p>
      </div>

      {/* Info Banner */}
      <div className="glass-card animate-fade-in-up" style={{
        padding: '16px 24px', marginBottom: 24,
        background: 'rgba(59, 130, 246, 0.1)',
        backdropFilter: 'blur(10px)',
        borderLeft: '3px solid #3b82f6',
      }}>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 8 }}>
          <strong>What is Clustering?</strong> K-Means groups similar resources by their CPU usage and cost patterns. Resources are automatically categorized into 4 segments: Idle (underutilized, can be deleted), Over-Provisioned (larger than needed, can be downsized), Optimal (right-sized, keep as is), and High Usage (heavily used, monitor for performance).
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          <strong>Business Benefit:</strong> Use cluster analysis to optimize resource sizing. Idle resources are cost waste. Over-provisioned resources have reserve capacity. This helps you right-size your infrastructure for cost efficiency.
        </p>
      </div>

      {/* Cluster Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {cluster_info.map((cluster, i) => {
          const label = cluster.label;
          const isSelected = selectedCluster === label;
          return (
            <div
              key={label}
              className="glass-card animate-fade-in-up"
              onClick={() => setSelectedCluster(isSelected ? null : label)}
              style={{
                padding: 20, cursor: 'pointer',
                animationDelay: `${i * 0.1}s`, 
                animationFillMode: 'both',
                borderColor: isSelected ? CLUSTER_COLORS[label] : undefined,
                boxShadow: isSelected ? `0 0 20px ${CLUSTER_COLORS[label]}30` : undefined,
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              <div style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(135deg, ${CLUSTER_COLORS[label]}08 0%, transparent 100%)`,
                pointerEvents: 'none',
              }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 24 }}>{CLUSTER_ICONS[label]}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{CLUSTER_LABELS[label]}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{cluster.count} resources</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11 }}>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Avg CPU</div>
                  <div style={{ fontWeight: 700, color: CLUSTER_COLORS[label] }}>{cluster.avg_cpu?.toFixed(1)}%</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Avg Cost</div>
                  <div style={{ fontWeight: 700, color: CLUSTER_COLORS[label] }}>{formatCurrency(cluster.avg_cost, { maximumFractionDigits: 4 })}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Scatter Plot */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.4s', animationFillMode: 'both' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cpu size={18} color="#3b82f6" /> CPU Usage vs Cost (by Cluster)
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            <strong>Understanding the Scatter Plot:</strong> Each dot represents a resource. X-axis = CPU utilization level, Y-axis = hourly cost. Cluster colors group resources with similar patterns. Look for resources far from the cluster center (potential data quality issues) or very expensive for low usage (overprovisioned).
          </p>
          <ResponsiveContainer width="100%" height={360}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="cpu_usage" name="CPU Usage" unit="%" tick={{ fontSize: 10, fill: '#64748b' }}
                label={{ value: 'CPU Usage (%)', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#94a3b8' }} />
              <YAxis dataKey="cost_per_hour" name="Cost/hr" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 2 })}
                label={{ value: `Cost/hr (${currency.code})`, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div style={{ background: 'rgba(255,255,255,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(79,70,229,0.2)', fontSize: 12, color: '#1a1a1a' }}>
                    <div style={{ fontWeight: 600 }}>{d.resource_id} — {d.vm_type}</div>
                    <div>CPU: {d.cpu_usage}% | Cost: {formatCurrency(d.cost_per_hour, { maximumFractionDigits: 4 })}/hr</div>
                  </div>
                );
              }} />
              {Object.entries(scatterByCluster).map(([label, points]) => (
                <Scatter
                  key={label}
                  name={CLUSTER_LABELS[label] || label}
                  data={points.slice(0, 100)}
                  fill={CLUSTER_COLORS[label] || '#6366f1'}
                  fillOpacity={0.7}
                  r={4}
                />
              ))}
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.5s', animationFillMode: 'both' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Network size={18} color="#10b981" /> Cluster Distribution
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            <strong>Breakdown by Segment:</strong> The donut chart shows what percentage of your resources fall into each cluster. Ideal infrastructure has many Optimal + High Usage resources and few Idle or Over-Provisioned ones. Hover over segments to see exact counts.
          </p>
          <ResponsiveContainer width="100%" height={360}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                outerRadius={110} innerRadius={60} paddingAngle={4} strokeWidth={0}>
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div style={{ background: 'rgba(255,255,255,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(79,70,229,0.2)', fontSize: 12, color: '#1a1a1a' }}>
                    {payload[0].name}: <b>{payload[0].value} resources</b>
                  </div>
                );
              }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Resource Table */}
      <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.6s', animationFillMode: 'both' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Server size={18} color="#06b6d4" />
            {selectedCluster ? `${CLUSTER_LABELS[selectedCluster]} Resources` : 'All Resources'}
          </h3>
          {selectedCluster && (
            <button className="btn-secondary" onClick={() => setSelectedCluster(null)} style={{ fontSize: 12, padding: '6px 16px' }}>
              Show All
            </button>
          )}
        </div>
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            <strong>Table Guide:</strong> View all resources with their metrics. Progress bars (colored by utilization level: Green &lt;50% = low, Orange 50-80% = medium, Red &gt;80% = high) show CPU and Memory usage. Cost/hr = hourly rate, Total Cost = cumulative spend. Click cluster cards above to filter by category.
          </p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>VM Type</th>
                <th>CPU %</th>
                <th>Memory %</th>
                <th>Cost/hr</th>
                <th>Total Cost</th>
                <th>Cluster</th>
              </tr>
            </thead>
            <tbody>
              {filteredResources?.slice(0, 50).map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{r.resource_id}</td>
                  <td style={{ fontSize: 12 }}>{r.vm_type}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="progress-bar" style={{ width: 60 }}>
                        <div className="progress-bar-fill" style={{
                          width: `${r.cpu_usage}%`,
                          background: r.cpu_usage > 80 ? '#dc2626' : r.cpu_usage > 50 ? '#d97706' : '#10b981',
                        }} />
                      </div>
                      <span style={{ fontSize: 11 }}>{r.cpu_usage}%</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="progress-bar" style={{ width: 60 }}>
                        <div className="progress-bar-fill" style={{
                          width: `${r.memory_usage}%`,
                          background: r.memory_usage > 80 ? '#dc2626' : r.memory_usage > 50 ? '#d97706' : '#10b981',
                        }} />
                      </div>
                      <span style={{ fontSize: 11 }}>{r.memory_usage}%</span>
                    </div>
                  </td>
                  <td style={{ fontSize: 12 }}>{formatCurrency(r.cost_per_hour, { maximumFractionDigits: 4 })}</td>
                  <td style={{ fontSize: 12, fontWeight: 600 }}>{formatCurrency(r.total_cost, { maximumFractionDigits: 2 })}</td>
                  <td>
                    <span className={`badge badge-${r.cluster_label === 'idle' ? 'critical' : r.cluster_label === 'overprovisioned' ? 'high' : r.cluster_label === 'optimal' ? 'low' : 'info'}`}>
                      {CLUSTER_ICONS[r.cluster_label]} {CLUSTER_LABELS[r.cluster_label] || r.cluster_label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 500, margin: '60px auto' }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Cluster Data</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>{message}</p>
      <button className="btn-primary" onClick={onRetry}>Retry</button>
    </div>
  );
}
