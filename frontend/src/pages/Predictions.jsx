/**
 * Predictions Page — Cost prediction visualization
 * Shows actual vs predicted cost scatter plot and metrics
 */
import { useState, useEffect } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, ReferenceLine, BarChart, Bar, Cell,
  ComposedChart, Area
} from 'recharts';
import { TrendingUp, Target, Sigma, ArrowRight, Calculator } from 'lucide-react';
import { getPredictions, predictCost } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';

const FEATURE_DEFAULTS = {
  cpu_usage: 50,
  memory_usage: 40,
  disk_usage: 30,
  network_in: 25,
  network_out: 15,
  uptime_hours: 18,
  cost_per_hour: 0.096,
};

export default function Predictions() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [predictForm, setPredictForm] = useState(FEATURE_DEFAULTS);
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const { formatCurrency, currency } = useCurrency();

  useEffect(() => { loadPredictions(); }, []);

  async function loadPredictions() {
    try {
      setLoading(true);
      const res = await getPredictions();
      if (res.success) setData(res);
      else setError(res.error);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  async function handlePredict() {
    setPredicting(true);
    try {
      const res = await predictCost(predictForm);
      if (res.success) setPrediction(res.predicted_cost);
    } catch (err) { setError(err.message); }
    finally { setPredicting(false); }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><div className="spinner" /></div>;
  if (error) return <ErrorState message={error} onRetry={loadPredictions} />;
  if (!data) return null;

  // Prepare scatter data
  const scatterData = data.actual.map((actual, i) => ({
    actual: parseFloat(actual.toFixed(4)),
    predicted: parseFloat(data.predicted[i].toFixed(4)),
  }));

  // Residuals
  const residualData = data.actual.map((actual, i) => ({
    index: i,
    residual: parseFloat((actual - data.predicted[i]).toFixed(4)),
  }));

  // Accuracy distribution
  const accuracyBuckets = { 'Very Close (±5%)': 0, 'Close (±10%)': 0, 'Fair (±20%)': 0, 'Off (>20%)': 0 };
  data.actual.forEach((actual, i) => {
    const pctError = actual !== 0 ? Math.abs((actual - data.predicted[i]) / actual * 100) : 0;
    if (pctError <= 5) accuracyBuckets['Very Close (±5%)']++;
    else if (pctError <= 10) accuracyBuckets['Close (±10%)']++;
    else if (pctError <= 20) accuracyBuckets['Fair (±20%)']++;
    else accuracyBuckets['Off (>20%)']++;
  });
  const accuracyData = Object.entries(accuracyBuckets).map(([name, value]) => ({ name, value }));
  const accColors = ['#10b981', '#06b6d4', '#f59e0b', '#f43f5e'];

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          Cost Predictions
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          ML-powered cost predictions using Linear Regression
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
          Cost metrics and outputs are displayed in {currency.code}.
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
          <strong>What is Cost Prediction?</strong> Our machine learning model learns patterns from historical cloud usage data to predict future costs. By analyzing CPU usage, memory consumption, disk usage, network traffic, and other metrics, the model estimates what a similar workload is likely to cost.
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Use these predictions to budget for new resources, forecast monthly expenses, or estimate the cost impact of deploying new workloads.
        </p>
      </div>

      {/* Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <MetricCard icon={Target} label="R² Score" value={data.metrics.r2_score} color="#3b82f6" delay="0s" tooltip="Coefficient of determination - how well the model explains cost variation (0-1, higher is better)" />
        <MetricCard icon={TrendingUp} label="Accuracy" value={`${data.metrics.accuracy_pct}%`} color="#10b981" delay="0.1s" tooltip="Percentage of predictions within acceptable error margin" />
        <MetricCard icon={Sigma} label="MAE" value={formatCurrency(data.metrics.mae, { maximumFractionDigits: 4 })} color="#f59e0b" delay="0.2s" tooltip="Mean Absolute Error - average difference between actual and predicted costs" />
        <MetricCard icon={Sigma} label="RMSE" value={formatCurrency(data.metrics.rmse, { maximumFractionDigits: 4 })} color="#0ea5e9" delay="0.3s" tooltip="Root Mean Square Error - penalizes larger errors more heavily than MAE" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Actual vs Predicted Scatter */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.4s', animationFillMode: 'both' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={18} color="#3b82f6" /> Actual vs Predicted Cost
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            Compares model predictions against actual spend for each sample. Each point represents one resource, with X-axis showing actual cost and Y-axis showing predicted cost. Points near the diagonal line indicate accurate predictions.
          </p>
          <ResponsiveContainer width="100%" height={320}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="actual" name="Actual" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
                label={{ value: `Actual Cost (${currency.code})`, position: 'insideBottom', offset: -5, fontSize: 11, fill: '#94a3b8' }} />
              <YAxis dataKey="predicted" name="Predicted" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
                label={{ value: `Predicted (${currency.code})`, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                    <div>Actual: <b>{formatCurrency(payload[0].payload.actual, { maximumFractionDigits: 4 })}</b></div>
                    <div>Predicted: <b>{formatCurrency(payload[0].payload.predicted, { maximumFractionDigits: 4 })}</b></div>
                  </div>
                );
              }} />
              <ReferenceLine segment={[{ x: 0, y: 0 }, { x: Math.max(...scatterData.map((row) => row.actual)), y: Math.max(...scatterData.map((row) => row.actual)) }]} stroke="#6366f1" strokeDasharray="5 5" strokeOpacity={0.5} />
              <Scatter data={scatterData} fill="#6366f1" fillOpacity={0.6} r={4} />
            </ScatterChart>
          </ResponsiveContainer>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
            Points closer to the diagonal line = better predictions
          </p>
        </div>

        {/* Accuracy Distribution */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.5s', animationFillMode: 'both' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="#10b981" /> Prediction Accuracy Distribution
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            Categorizes predictions by percentage error: Very Close (±5%) indicates excellent accuracy, Close (±10%) is good, Fair (±20%) is acceptable, and Off (&gt;20%) suggests outlier resources that don't follow typical patterns.
          </p>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={accuracyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                    {payload[0].payload.name}: <b>{payload[0].value} predictions</b>
                  </div>
                );
              }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={50}>
                {accuracyData.map((_, i) => <Cell key={i} fill={accColors[i]} fillOpacity={0.8} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Residual Plot */}
      <div className="glass-card animate-fade-in-up" style={{ padding: 24, marginBottom: 20, animationDelay: '0.6s', animationFillMode: 'both' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sigma size={18} color="#f59e0b" /> Prediction Residuals
        </h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
          <strong>What is a Residual?</strong> Residual = Actual Cost - Predicted Cost. Positive residuals mean we underestimated; negative means we overestimated. A well-fitted model shows residuals clustered around zero with no systematic pattern. Large or persistent residuals indicate the model doesn't capture all factors affecting cost.
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={residualData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="index" tick={{ fontSize: 10, fill: '#64748b' }} label={{ value: 'Sample Index', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
            <Tooltip content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              return (
                <div style={{ background: 'rgba(17,24,39,0.95)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', fontSize: 12 }}>
                  Residual: <b>{formatCurrency(payload[0].value, { maximumFractionDigits: 4 })}</b>
                </div>
              );
            }} />
            <ReferenceLine y={0} stroke="#6366f1" strokeDasharray="5 5" />
            <Area type="monotone" dataKey="residual" fill="rgba(245,158,11,0.1)" stroke="#f59e0b" strokeWidth={1.5} />
          </ComposedChart>
        </ResponsiveContainer>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
          Residuals clustered around 0 indicate a well-fitted model
        </p>
      </div>

      {/* Cost Calculator */}
      <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: '0.6s', opacity: 0 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calculator size={18} color="#a855f7" /> Cost Calculator
        </h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
          <strong>Estimate Cost for New Resources:</strong> Adjust workload metrics below to match your planned resource configuration. Enter CPU %, memory %, disk usage, network traffic (IN/OUT), uptime hours, and hourly rate. The model will predict the total cost for this workload.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr) auto', gap: 12, alignItems: 'end' }}>
          {Object.entries(predictForm).map(([key, val]) => (
            <div key={key}>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                {key.replace(/_/g, ' ')}
              </label>
              <input
                type="number"
                value={val}
                onChange={(e) => setPredictForm(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                step={key === 'cost_per_hour' ? 0.01 : 1}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: 8, fontSize: 13,
                  background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)', outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => { e.target.style.borderColor = '#6366f1'; }}
                onBlur={(e) => { e.target.style.borderColor = 'var(--border-color)'; }}
              />
            </div>
          ))}
          <button className="btn-primary" onClick={handlePredict} disabled={predicting}
            style={{ height: 42, display: 'flex', alignItems: 'center', gap: 6 }}>
            {predicting ? <div className="spinner-sm" /> : <><ArrowRight size={14} /> Predict</>}
          </button>
        </div>

        {prediction !== null && (
          <div style={{
            marginTop: 16, padding: '16px 24px', background: 'rgba(99,102,241,0.08)',
            borderRadius: 12, border: '1px solid rgba(99,102,241,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
          }}>
            <TrendingUp size={20} color="#6366f1" />
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Predicted Cost:</span>
            <span style={{ fontSize: 24, fontWeight: 800, color: '#6366f1' }}>{formatCurrency(prediction, { maximumFractionDigits: 4 })}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, color, delay, tooltip }) {
  const [isHovered, setIsHovered] = useState(false);
  
  // Color mapping for background on hover
  const colorMap = {
    '#3b82f6': { hoverBg: '#eff6ff', borderColor: '#3b82f6', textColor: '#1e40af' },
    '#10b981': { hoverBg: '#f0fdf4', borderColor: '#10b981', textColor: '#065f46' },
    '#f59e0b': { hoverBg: '#fffbeb', borderColor: '#f59e0b', textColor: '#b45309' },
    '#0ea5e9': { hoverBg: '#ecf9ff', borderColor: '#0ea5e9', textColor: '#0369a1' },
  };
  
  const colorConfig = colorMap[color] || { hoverBg: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.5)', textColor: color };

  return (
    <div 
      className="glass-card animate-fade-in-up" 
      style={{ 
        padding: 20, 
        textAlign: 'center', 
        animationDelay: delay, 
        animationFillMode: 'both',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        background: isHovered ? colorConfig.hoverBg : 'rgba(255,255,255,0.02)',
        border: `1.5px solid ${isHovered ? colorConfig.borderColor : 'rgba(255,255,255,0.08)'}`,
        transform: isHovered ? 'translateY(-8px) scale(1.02)' : 'translateY(0) scale(1)',
        boxShadow: isHovered ? `0 12px 24px ${color}40, inset 0 1px 2px rgba(255,255,255,0.1)` : '0 4px 12px rgba(59, 130, 246, 0.08)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={tooltip}
    >
      <div style={{
        position: 'absolute',
        inset: 0,
        background: isHovered ? `linear-gradient(135deg, ${color}20 0%, ${color}05 100%)` : `linear-gradient(135deg, ${color}08 0%, transparent 100%)`,
        pointerEvents: 'none',
        transition: 'all 0.3s',
      }} />
      
      <Icon 
        size={22} 
        color={isHovered ? colorConfig.textColor : color} 
        style={{ 
          marginBottom: 8,
          transition: 'color 0.3s',
          transform: isHovered ? 'scale(1.15) rotate(5deg)' : 'scale(1)',
        }} 
      />
      
      <div style={{ 
        fontSize: 24, 
        fontWeight: 800, 
        color: isHovered ? colorConfig.textColor : 'var(--text-primary)', 
        marginBottom: 4,
        transition: 'color 0.3s',
      }}>
        {value}
      </div>
      
      <div style={{ 
        fontSize: 12, 
        color: isHovered ? colorConfig.textColor : 'var(--text-muted)', 
        fontWeight: 500,
        transition: 'color 0.3s',
      }}>
        {label}
      </div>
      
      {tooltip && (
        <div style={{ 
          fontSize: 10, 
          color: isHovered ? colorConfig.textColor : 'var(--text-muted)', 
          marginTop: 8, 
          fontStyle: 'italic', 
          opacity: isHovered ? 1 : 0.7,
          transition: 'all 0.3s',
        }}>
          ℹ️ {tooltip}
        </div>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 500, margin: '60px auto' }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Predictions Available</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>{message}</p>
      <button className="btn-primary" onClick={onRetry}>Retry</button>
    </div>
  );
}
