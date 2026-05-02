/**
 * Recommendations Page — AI-driven optimization suggestions
 * Shows actionable cost-saving recommendations with estimated savings
 */
import { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import {
  Lightbulb, DollarSign, TrendingDown, Zap, Power, Maximize2,
  Calendar, Globe, HardDrive, BarChart3, AlertTriangle, ChevronDown, ChevronUp,
  Download, Filter, ArrowDownRight
} from 'lucide-react';
import { getRecommendations } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';

const TYPE_ICONS = {
  shutdown: Power,
  rightsize: Maximize2,
  reserved_instance: Calendar,
  region_move: Globe,
  disk_alert: HardDrive,
  autoscale: BarChart3,
  anomaly: AlertTriangle,
};

const TYPE_COLORS = {
  shutdown: '#f43f5e',
  rightsize: '#f59e0b',
  reserved_instance: '#6366f1',
  region_move: '#06b6d4',
  disk_alert: '#a855f7',
  autoscale: '#10b981',
  anomaly: '#f43f5e',
};

export default function Recommendations() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedItem, setExpandedItem] = useState(null);
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const { formatCurrency, currency } = useCurrency();

  useEffect(() => { loadRecommendations(); }, []);

  async function loadRecommendations() {
    try {
      setLoading(true);
      const res = await getRecommendations();
      if (res.success) setData(res);
      else setError(res.error);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><div className="spinner" /></div>;
  if (error) return <ErrorState message={error} onRetry={loadRecommendations} />;
  if (!data) return null;

  const { recommendations, summary } = data;

  // Filter recommendations
  let filtered = recommendations || [];
  if (filterSeverity !== 'all') {
    filtered = filtered.filter(r => r.severity === filterSeverity);
  }
  if (filterType !== 'all') {
    filtered = filtered.filter(r => r.recommendations?.some(rec => rec.type === filterType));
  }

  // Savings by type for pie chart
  const savingsByType = summary?.savings_by_type
    ? Object.entries(summary.savings_by_type).map(([type, savings]) => ({
        name: type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        value: savings,
        color: TYPE_COLORS[type] || '#6366f1',
      }))
    : [];

  // Severity distribution
  const severityData = summary?.severity_distribution
    ? Object.entries(summary.severity_distribution).map(([sev, count]) => ({
        name: sev.charAt(0).toUpperCase() + sev.slice(1),
        value: count,
      }))
    : [];
  const sevColors = { Critical: '#f43f5e', High: '#f59e0b', Medium: '#06b6d4', Low: '#10b981' };

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          Optimization Recommendations
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          AI-powered suggestions to reduce your cloud spending
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
          Savings estimates and costs are shown in {currency.code}.
        </p>
      </div>

      {/* Savings Banner */}
      <div className="glass-card animate-fade-in-up" style={{
        padding: '28px 32px', marginBottom: 24, animationDelay: '0.1s', opacity: 0,
        background: 'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(6,182,212,0.05) 100%)',
        borderLeft: '4px solid #10b981',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Zap size={20} color="#10b981" />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Potential Savings Identified
              </span>
            </div>
            <div style={{ fontSize: 42, fontWeight: 800, color: '#10b981', lineHeight: 1.1 }}>
              {formatCurrency(summary?.total_potential_savings, { maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              {summary?.savings_percentage}% of total spend ({formatCurrency(summary?.total_current_cost, { maximumFractionDigits: 2 })})
            </div>
          </div>
          <div style={{ display: 'flex', gap: 24 }}>
            <MiniStat label="Current Cost" value={formatCurrency(summary?.total_current_cost, { maximumFractionDigits: 2 })} color="var(--text-primary)" />
            <MiniStat label="Optimized Cost" value={formatCurrency(summary?.optimized_cost, { maximumFractionDigits: 2 })} color="#10b981" />
            <MiniStat label="Resources" value={`${data.resources_with_recommendations}/${data.total_resources}`} color="#6366f1" />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        {/* Savings by Type */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.2s', opacity: 0 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DollarSign size={18} color="#10b981" /> Savings by Strategy
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            Shows which optimization actions contribute most to total potential savings.
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={savingsByType} dataKey="value" nameKey="name" cx="50%" cy="50%"
                outerRadius={95} innerRadius={50} paddingAngle={3} strokeWidth={0}>
                {savingsByType.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                    {payload[0].name}: <b>{formatCurrency(payload[0].value, { maximumFractionDigits: 2 })}</b>
                  </div>
                );
              }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }}>
            {savingsByType.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                {s.name}
              </div>
            ))}
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.3s', opacity: 0 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="#f59e0b" /> Severity Distribution
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            Indicates urgency mix so teams can prioritize critical actions first.
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={severityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                    {payload[0].payload.name}: <b>{payload[0].value} recommendations</b>
                  </div>
                );
              }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={50}>
                {severityData.map((entry, i) => <Cell key={i} fill={sevColors[entry.name] || '#6366f1'} fillOpacity={0.8} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card-static" style={{ padding: '12px 20px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Filter size={14} color="var(--text-muted)" />
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Filters:</span>
        </div>
        <select
          value={filterSeverity}
          onChange={(e) => setFilterSeverity(e.target.value)}
          style={{
            padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 500,
            background: 'rgba(59, 130, 246, 0.08)', border: '1px solid var(--border-color)',
            color: 'var(--text-primary)', outline: 'none', cursor: 'pointer',
          }}
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          style={{
            padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 500,
            background: 'rgba(59, 130, 246, 0.08)', border: '1px solid var(--border-color)',
            color: 'var(--text-primary)', outline: 'none', cursor: 'pointer',
          }}
        >
          <option value="all">All Types</option>
          <option value="shutdown">Shutdown</option>
          <option value="rightsize">Rightsize</option>
          <option value="reserved_instance">Reserved Instance</option>
          <option value="region_move">Region Move</option>
          <option value="autoscale">Auto-scale</option>
          <option value="anomaly">Anomaly</option>
        </select>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Showing {filtered.length} of {recommendations?.length} recommendations
        </span>
      </div>

      {/* Recommendations List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.slice(0, 30).map((rec, i) => (
          <RecommendationCard
            key={i}
            rec={rec}
            expanded={expandedItem === i}
            onToggle={() => setExpandedItem(expandedItem === i ? null : i)}
            index={i}
            formatCurrency={formatCurrency}
          />
        ))}
      </div>
    </div>
  );
}

function RecommendationCard({ rec, expanded, onToggle, index, formatCurrency }) {
  return (
    <div
      className="glass-card animate-fade-in-up"
      style={{
        padding: 0, overflow: 'hidden', cursor: 'pointer',
        animationDelay: `${0.4 + index * 0.03}s`, opacity: 0,
        transition: 'all 0.3s ease',
      }}
      onClick={onToggle}
    >
      {/* Header */}
      <div style={{
        padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: expanded ? '1px solid var(--border-color)' : 'none',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
          <span className={`badge badge-${rec.severity}`}>{rec.severity}</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{rec.resource_id} — {rec.vm_type}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{rec.region} • {rec.department}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Current Cost</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{formatCurrency(rec.current_cost, { maximumFractionDigits: 4 })}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: '#10b981' }}>Savings</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#10b981' }}>
              <ArrowDownRight size={12} style={{ display: 'inline' }} /> {formatCurrency(rec.total_savings, { maximumFractionDigits: 2 })}
            </div>
          </div>
          <div style={{ width: 1, height: 30, background: 'var(--border-color)' }} />
          <div style={{ color: 'var(--text-muted)', transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'none' }}>
            <ChevronDown size={16} />
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={{ padding: '16px 20px', background: 'rgba(59, 130, 246, 0.05)' }}>
          {/* Usage Stats */}
          <div style={{ display: 'flex', gap: 24, marginBottom: 16, fontSize: 12 }}>
            <UsageStat label="CPU" value={rec.cpu_usage} />
            <UsageStat label="Memory" value={rec.memory_usage} />
            <UsageStat label="Disk" value={rec.disk_usage} />
            {rec.cluster_label && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Cluster: </span>
                <span style={{ fontWeight: 600 }}>{rec.cluster_label}</span>
              </div>
            )}
            {rec.is_anomaly && (
              <span className="badge badge-critical">⚠️ Anomaly</span>
            )}
          </div>

          {/* Recommendations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rec.recommendations?.map((r, j) => {
              const Icon = TYPE_ICONS[r.type] || Lightbulb;
              return (
                <div key={j} style={{
                  padding: '12px 16px', borderRadius: 10,
                  background: `rgba(${hexToRgb(TYPE_COLORS[r.type] || '#6366f1')}, 0.06)`,
                  border: `1px solid rgba(${hexToRgb(TYPE_COLORS[r.type] || '#6366f1')}, 0.12)`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Icon size={14} color={TYPE_COLORS[r.type]} />
                      <span style={{ fontWeight: 700, fontSize: 13, color: TYPE_COLORS[r.type] }}>{r.action}</span>
                    </div>
                    {r.estimated_savings > 0 && (
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#10b981' }}>
                        Save {formatCurrency(r.estimated_savings, { maximumFractionDigits: 2 })}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{r.reason}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function UsageStat({ label, value }) {
  const color = value > 80 ? '#f43f5e' : value > 50 ? '#f59e0b' : value < 15 ? '#f43f5e' : '#10b981';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}:</span>
      <div className="progress-bar" style={{ width: 50 }}>
        <div className="progress-bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
      <span style={{ fontWeight: 600, color }}>{value?.toFixed(1)}%</span>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color }}>{value}</div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 500, margin: '60px auto' }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Recommendations</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>{message}</p>
      <button className="btn-primary" onClick={onRetry}>Retry</button>
    </div>
  );
}

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1], 16)}, ${parseInt(r[2], 16)}, ${parseInt(r[3], 16)}` : '99, 102, 241';
}
