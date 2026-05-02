import { useState } from 'react';
import { Sparkles, TrendingDown, CalendarClock, BadgeDollarSign, ServerCog } from 'lucide-react';
import { simulateScenario } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';

const BASELINE_DEFAULTS = {
  cpu_usage: 62,
  memory_usage: 58,
  disk_usage: 44,
  network_in: 28,
  network_out: 18,
  uptime_hours: 24,
  cost_per_hour: 0.21,
};

const ADJUSTMENT_DEFAULTS = {
  cpu_reduction_pct: 15,
  memory_reduction_pct: 10,
  disk_reduction_pct: 0,
  schedule_hours_reduced: 8,
  commitment_discount_pct: 20,
  cheaper_region_discount_pct: 8,
};

export default function Optimizer() {
  const [baseline, setBaseline] = useState(BASELINE_DEFAULTS);
  const [adjustments, setAdjustments] = useState(ADJUSTMENT_DEFAULTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { formatCurrency, currency } = useCurrency();

  async function runSimulation() {
    setLoading(true);
    setError(null);
    try {
      const response = await simulateScenario({ baseline, adjustments });
      if (response.success) setResult(response);
      else setError(response.error);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          What-If Optimizer
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          Simulate savings from rightsizing, scheduling, commitment discounts, and region moves.
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
          Forecasted savings and cost outputs are shown in {currency.code}.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 20 }}>
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, opacity: 0, animationDelay: '0.1s' }}>
          <SectionTitle icon={ServerCog} color="#6366f1" title="Baseline Resource" />
          <p style={subtitleStyle}>Define the current workload profile you want to optimize.</p>
          <div style={formGridStyle}>
            {Object.entries(baseline).map(([key, value]) => (
              <Field
                key={key}
                label={key}
                value={value}
                onChange={(next) => setBaseline((prev) => ({ ...prev, [key]: next }))}
                step={key === 'cost_per_hour' ? 0.01 : 1}
              />
            ))}
          </div>
        </div>

        <div className="glass-card animate-fade-in-up" style={{ padding: 24, opacity: 0, animationDelay: '0.2s' }}>
          <SectionTitle icon={Sparkles} color="#14b8a6" title="Optimization Levers" />
          <p style={subtitleStyle}>Tune the scenario to see how much spend could be removed.</p>
          <div style={formGridStyle}>
            {Object.entries(adjustments).map(([key, value]) => (
              <Field
                key={key}
                label={key}
                value={value}
                onChange={(next) => setAdjustments((prev) => ({ ...prev, [key]: next }))}
                step={key.includes('hours') ? 1 : 1}
              />
            ))}
          </div>
          <button className="btn-primary" style={{ width: '100%', marginTop: 18 }} onClick={runSimulation} disabled={loading}>
            {loading ? 'Running scenario...' : 'Run What-If Scenario'}
          </button>
          {error && <p style={{ color: '#f43f5e', marginTop: 12, fontSize: 13 }}>{error}</p>}
        </div>
      </div>

      {result && (
        <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          <MetricCard icon={BadgeDollarSign} color="#6366f1" label="Current Daily Cost" value={formatCurrency(result.baseline_prediction, { maximumFractionDigits: 4 })} />
          <MetricCard icon={TrendingDown} color="#10b981" label="Optimized Daily Cost" value={formatCurrency(result.optimized_prediction, { maximumFractionDigits: 4 })} />
          <MetricCard icon={Sparkles} color="#14b8a6" label="Monthly Savings" value={formatCurrency(result.monthly_savings, { maximumFractionDigits: 2 })} />
          <MetricCard icon={CalendarClock} color="#f59e0b" label="Annual Savings" value={formatCurrency(result.annual_savings, { maximumFractionDigits: 2 })} />

          <div className="glass-card animate-fade-in-up" style={{ gridColumn: '1 / -1', padding: 24, opacity: 0, animationDelay: '0.3s' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 13, color: '#10b981', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Savings Snapshot
                </div>
                <div style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1, marginTop: 6 }}>
                  {result.savings_pct}% lower than baseline
                </div>
              </div>
              <div style={{ minWidth: 240 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Scenario summary</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(result.scenario_summary.length ? result.scenario_summary : ['No adjustments applied']).map((item) => (
                    <span key={item} className="badge badge-low">{item}</span>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <ComparisonPanel
                title="Baseline"
                color="#6366f1"
                data={result.baseline}
                formatCurrency={formatCurrency}
              />
              <ComparisonPanel
                title="Optimized"
                color="#10b981"
                data={result.optimized}
                formatCurrency={formatCurrency}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionTitle({ icon: Icon, color, title }) {
  return (
    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
      <Icon size={18} color={color} /> {title}
    </h3>
  );
}

function Field({ label, value, onChange, step }) {
  return (
    <div>
      <label style={labelStyle}>{label.replace(/_/g, ' ')}</label>
      <input
        type="number"
        value={value}
        step={step}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        style={inputStyle}
      />
    </div>
  );
}

function MetricCard({ icon: Icon, color, label, value }) {
  return (
    <div className="glass-card animate-fade-in-up" style={{ padding: 20, opacity: 0 }}>
      <Icon size={20} color={color} style={{ marginBottom: 10 }} />
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
    </div>
  );
}

function ComparisonPanel({ title, color, data, formatCurrency }) {
  return (
    <div style={{ padding: 18, borderRadius: 14, background: `rgba(255,255,255,0.02)`, border: `1px solid ${color}33` }}>
      <div style={{ fontSize: 14, fontWeight: 700, color, marginBottom: 12 }}>{title}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        {Object.entries(data).map(([key, value]) => (
          <div key={key}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {key.replace(/_/g, ' ')}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              {key === 'cost_per_hour' ? formatCurrency(value, { maximumFractionDigits: 4 }) : Number(value).toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const subtitleStyle = { fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 };
const formGridStyle = { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 };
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
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid var(--border-color)',
  color: 'var(--text-primary)',
  outline: 'none',
};
