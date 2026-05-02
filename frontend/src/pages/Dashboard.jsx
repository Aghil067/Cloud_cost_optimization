import { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, RadarChart, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Legend, LineChart, Line
} from 'recharts';
import {
  DollarSign, Cpu, HardDrive, Server, Globe, Zap, Activity, Filter, Wallet
} from 'lucide-react';
import { getBudgetInsights, getDashboard, getFilterOptions } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';

const COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#0ea5e9', '#ec4899'];
const EMPTY_FILTERS = { region: 'all', department: 'all', vm_type: 'all', behavior: 'all' };

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [budget, setBudget] = useState(null);
  const [filterOptions, setFilterOptions] = useState({ region: [], department: [], vm_type: [], behavior: [] });
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [monthlyBudget, setMonthlyBudget] = useState(5000);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { formatCurrency, currency } = useCurrency();

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [filters, monthlyBudget]);

  async function loadFilterOptions() {
    try {
      const res = await getFilterOptions();
      if (res.success) setFilterOptions(res.filters);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadDashboard() {
    try {
      setLoading(true);
      setError(null);
      const [dashboardRes, budgetRes] = await Promise.all([
        getDashboard(filters),
        getBudgetInsights({ ...filters, monthly_budget: monthlyBudget }),
      ]);

      if (!dashboardRes.success) throw new Error(dashboardRes.error);
      if (!budgetRes.success) throw new Error(budgetRes.error);

      setData(dashboardRes);
      setBudget(budgetRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
  }

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;
  if (!data || !budget) return null;

  const { stats, cost_by_vm, cost_by_region, cost_by_department, usage_distribution, daily_cost, models } = data;
  const usageRadarData = [
    { metric: 'CPU Low', value: usage_distribution?.cpu?.low || 0 },
    { metric: 'CPU Med', value: usage_distribution?.cpu?.medium || 0 },
    { metric: 'CPU High', value: usage_distribution?.cpu?.high || 0 },
    { metric: 'Mem Low', value: usage_distribution?.memory?.low || 0 },
    { metric: 'Mem Med', value: usage_distribution?.memory?.medium || 0 },
    { metric: 'Mem High', value: usage_distribution?.memory?.high || 0 },
  ];

  return (
    <div>
      <div className="animate-fade-in-up" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px rgba(16,185,129,0.5)' }} />
          <span style={{ fontSize: 13, color: '#10b981', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Live Analysis
          </span>
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          Cloud Cost Dashboard
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          Filter the dataset, monitor budget burn, and inspect cloud spend patterns in {currency.code}.
        </p>
      </div>

      <div className="glass-card-static" style={{ padding: '16px 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter size={15} color="var(--text-muted)" />
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Analytics Filters
            </span>
          </div>
          <button
            onClick={resetFilters}
            style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-muted)', borderRadius: 8, padding: '8px 12px', cursor: 'pointer' }}
          >
            Reset Filters
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12 }}>
          <FilterSelect label="Region" value={filters.region} options={filterOptions.region} onChange={(value) => updateFilter('region', value)} />
          <FilterSelect label="Department" value={filters.department} options={filterOptions.department} onChange={(value) => updateFilter('department', value)} />
          <FilterSelect label="VM Type" value={filters.vm_type} options={filterOptions.vm_type} onChange={(value) => updateFilter('vm_type', value)} />
          <FilterSelect label="Behavior" value={filters.behavior} options={filterOptions.behavior} onChange={(value) => updateFilter('behavior', value)} />
          <div>
            <label style={labelStyle}>Monthly budget</label>
            <input
              type="number"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(parseFloat(e.target.value) || 0)}
              style={inputStyle}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard icon={DollarSign} label="Total Cost" value={formatCurrency(stats.total_cost, { maximumFractionDigits: 2 })} subtitle={`Avg: ${formatCurrency(stats.avg_cost, { maximumFractionDigits: 4 })}/resource`} color="#6366f1" delay={0} />
        <StatCard icon={Server} label="Resources" value={stats.total_resources.toLocaleString()} subtitle={`${stats.unique_vm_types} VM types`} color="#06b6d4" delay={0.1} />
        <StatCard icon={Cpu} label="Avg CPU" value={`${stats.avg_cpu}%`} subtitle="Across filtered resources" color="#10b981" delay={0.2} />
        <StatCard icon={HardDrive} label="Avg Memory" value={`${stats.avg_memory}%`} subtitle="Utilization rate" color="#f59e0b" delay={0.3} />
        <StatCard icon={Globe} label="Regions" value={stats.unique_regions} subtitle="Active cloud locations" color="#a855f7" delay={0.4} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 20, marginBottom: 24 }}>
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0s', animationFillMode: 'both' }}>
          <h3 style={sectionTitle}><Wallet size={18} color="#10b981" /> Budget Tracker</h3>
          <p style={sectionSubtitle}>Tracks burn rate for {budget.month} and flags projected overruns before they happen.</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
            <BudgetMetric label="Budget" value={formatCurrency(budget.monthly_budget, { maximumFractionDigits: 2 })} />
            <BudgetMetric label="Actual Spend" value={formatCurrency(budget.actual_spend, { maximumFractionDigits: 2 })} />
            <BudgetMetric label="Projected Month End" value={formatCurrency(budget.projected_month_end, { maximumFractionDigits: 2 })} />
          </div>

          <div style={{ padding: 16, borderRadius: 12, border: `1px solid ${statusColor(budget.status)}33`, background: `${statusColor(budget.status)}14`, marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: statusColor(budget.status), textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {budget.status}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, margin: '6px 0' }}>{budget.projected_utilization_pct}% projected utilization</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{budget.status_message}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <BudgetMetric label="Remaining Budget" value={formatCurrency(budget.remaining_budget, { maximumFractionDigits: 2 })} positive={budget.remaining_budget >= 0} />
            <BudgetMetric label="Avg Daily Spend" value={formatCurrency(budget.average_daily_spend, { maximumFractionDigits: 2 })} />
            <BudgetMetric label="Projected Overrun" value={formatCurrency(budget.projected_overrun, { maximumFractionDigits: 2 })} positive={budget.projected_overrun <= 0} />
          </div>
        </div>

        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.1s', animationFillMode: 'both' }}>
          <h3 style={sectionTitle}><Zap size={18} color="#06b6d4" /> Spend Velocity</h3>
          <p style={sectionSubtitle}>Shows daily spend movement for the filtered slice of your environment.</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={budget.daily_spend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(value) => value?.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(value) => formatCurrency(value, { maximumFractionDigits: 0 })} />
              <Tooltip content={<CurrencyTooltip formatCurrency={formatCurrency} />} />
              <Line type="monotone" dataKey="cost" stroke="#06b6d4" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {models && (
        <div className="glass-card animate-fade-in-up" style={{
          padding: '16px 24px', marginBottom: 24, animationDelay: '0.2s', animationFillMode: 'both',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
          borderLeft: `3px solid ${models.trained ? '#10b981' : '#f59e0b'}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Zap size={18} color={models.trained ? '#10b981' : '#f59e0b'} />
            <span style={{ fontWeight: 600, fontSize: 14 }}>
              ML Models: {models.trained ? 'Trained & Active' : 'Not Trained - Go to ML Training'}
            </span>
          </div>
          {models.trained && (
            <div style={{ display: 'flex', gap: 24, fontSize: 13, color: 'var(--text-secondary)' }}>
              <span>Accuracy: <b style={{ color: '#10b981' }}>{models.regression?.accuracy_pct || 0}%</b></span>
              <span>Anomalies: <b style={{ color: '#f43f5e' }}>{models.anomaly_detection?.anomalies_detected || 0}</b></span>
              <span>Clusters: <b style={{ color: '#6366f1' }}>{models.clustering?.n_clusters || 0}</b></span>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, marginBottom: 20 }}>
        <ChartCard title="Daily Cost Trend" icon={Activity} color="#6366f1" description="Tracks how total daily cloud spend is moving over time." delay={0.3}>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={daily_cost?.slice(-30)}>
              <defs>
                <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(value) => value?.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(value) => formatCurrency(value, { maximumFractionDigits: 0 })} />
              <Tooltip content={<CurrencyTooltip formatCurrency={formatCurrency} />} />
              <Area type="monotone" dataKey="cost" name="Daily Cost" stroke="#6366f1" fill="url(#costGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Cost by Region" icon={Globe} color="#06b6d4" description="Compares spending across regions to highlight geographic cost hotspots." delay={0.4}>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={cost_by_region} dataKey="total_cost" nameKey="region" cx="50%" cy="50%" outerRadius={100} innerRadius={55} paddingAngle={3} strokeWidth={0}>
                {cost_by_region?.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip content={<CurrencyTooltip formatCurrency={formatCurrency} />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <ChartCard title="Cost by VM Type" icon={Server} color="#10b981" description="Shows which VM families contribute most to filtered spend." delay={0.5}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cost_by_vm} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(value) => formatCurrency(value, { maximumFractionDigits: 0 })} />
              <YAxis dataKey="vm_type" type="category" width={120} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip content={<CurrencyTooltip formatCurrency={formatCurrency} />} />
              <Bar dataKey="total_cost" name="Total Cost" radius={[0, 6, 6, 0]} barSize={16}>
                {cost_by_vm?.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Usage Distribution" icon={Cpu} color="#f59e0b" description="Breaks down resource counts across low, medium, and high CPU and memory bands." delay={0.6}>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={usageRadarData}>
              <PolarGrid stroke="rgba(255,255,255,0.06)" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <PolarRadiusAxis tick={{ fontSize: 9, fill: '#64748b' }} />
              <Radar name="Resources" dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {cost_by_department?.length > 0 && (
        <ChartCard title="Cost by Department" icon={Wallet} color="#a855f7" description="Highlights department-level ownership of spend for budgeting and accountability." delay={0.7}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={cost_by_department}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(value) => formatCurrency(value, { maximumFractionDigits: 0 })} />
              <Tooltip content={<CurrencyTooltip formatCurrency={formatCurrency} />} />
              <Bar dataKey="total_cost" name="Total Cost" radius={[8, 8, 0, 0]} barSize={40}>
                {cost_by_department?.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
}

function FilterSelect({ label, value, options, onChange }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
        <option value="all">All</option>
        {options?.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subtitle, color, delay = 0 }) {
  return (
    <div 
      className="glass-card animate-fade-in-up" 
      style={{ 
        padding: 24,
        animationDelay: `${delay}s`,
        animationFillMode: 'both',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(135deg, ${color}08 0%, transparent 100%)`,
        pointerEvents: 'none',
      }} />
      <div style={{
        width: 44, height: 44, borderRadius: 12, marginBottom: 14,
        background: `rgba(${hexToRgb(color)}, 0.1)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: `1px solid rgba(${hexToRgb(color)}, 0.2)`,
        transition: 'all 0.3s ease',
      }}>
        <Icon size={20} color={color} />
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</div>
      {subtitle && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{subtitle}</div>}
    </div>
  );
}

function BudgetMetric({ label, value, positive }) {
  const color = positive === undefined ? 'var(--text-primary)' : positive ? '#10b981' : '#f43f5e';
  return (
    <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 800, marginTop: 6, color }}>{value}</div>
    </div>
  );
}

function ChartCard({ title, icon: Icon, color, description, children, delay = 0 }) {
  return (
    <div className="glass-card animate-fade-in-up" style={{ 
      padding: 24, 
      animationDelay: `${delay}s`, 
      animationFillMode: 'both',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(135deg, ${color}04 0%, transparent 100%)`,
        pointerEvents: 'none',
      }} />
      <h3 style={sectionTitle}><Icon size={18} color={color} /> {title}</h3>
      <p style={sectionSubtitle}>{description}</p>
      {children}
    </div>
  );
}

function CurrencyTooltip({ active, payload, label, formatCurrency }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
      {label && <div style={{ marginBottom: 6, color: '#94a3b8' }}>{label}</div>}
      {payload.map((item, index) => (
        <div key={index} style={{ color: item.color || '#fff' }}>
          {item.name || item.dataKey}: <b>{formatCurrency(item.value, { maximumFractionDigits: 2 })}</b>
        </div>
      ))}
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, gap: 16 }}>
      <div className="spinner" />
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading dashboard data...</p>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 500, margin: '60px auto' }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Data Available</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>{message}</p>
      <button className="btn-primary" onClick={onRetry}>Refresh</button>
    </div>
  );
}

function statusColor(status) {
  if (status === 'critical') return '#f43f5e';
  if (status === 'warning') return '#f59e0b';
  if (status === 'watch') return '#06b6d4';
  return '#10b981';
}

function hexToRgb(hex) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return match ? `${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}` : '99, 102, 241';
}

const sectionTitle = { fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 };
const sectionSubtitle = { fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 };
const labelStyle = {
  display: 'block',
  marginBottom: 6,
  fontSize: 11,
  color: 'var(--text-muted)',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};
const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  fontSize: 13,
  background: 'rgba(59, 130, 246, 0.08)',
  border: '1px solid var(--border-color)',
  color: 'var(--text-primary)',
  outline: 'none',
  cursor: 'pointer',
};
