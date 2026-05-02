/**
 * ML Training Page — Train & evaluate all ML models
 * Shows metrics, accuracy, and training progress
 */
import { useState } from 'react';
import {
  Brain, Play, CheckCircle2, Zap, Target, BarChart3,
  TrendingUp, AlertTriangle, Network, RefreshCw
} from 'lucide-react';
import { trainModels } from '../services/api';

export default function MLTraining({ onModelsReady }) {
  const [training, setTraining] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);

  async function handleTrain() {
    setTraining(true);
    setError(null);
    setResult(null);

    // Simulate progress while actual training happens
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) { clearInterval(progressInterval); return 90; }
        return prev + Math.random() * 15;
      });
    }, 300);

    try {
      const res = await trainModels();
      clearInterval(progressInterval);
      setProgress(100);
      if (res.success) {
        setResult(res);
        onModelsReady?.();
      } else {
        setError(res.error);
      }
    } catch (err) {
      clearInterval(progressInterval);
      setError(err.message);
    } finally {
      setTraining(false);
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          ML Model Training
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          Train machine learning models for cost prediction, clustering, and anomaly detection
        </p>
      </div>

      {/* Model Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 32 }}>
        <ModelCard
          icon={TrendingUp}
          title="Cost Prediction"
          algorithm="Linear Regression"
          description="Predicts future cloud costs based on resource usage patterns"
          color="#6366f1"
          delay="0.1s"
          features={['Usage → Cost mapping', 'R² accuracy score', 'MAE & RMSE metrics']}
          result={result?.regression}
        />
        <ModelCard
          icon={Network}
          title="Efficiency Clusters"
          algorithm="K-Means Clustering"
          description="Segments resources into idle, optimal, and over-provisioned groups"
          color="#10b981"
          delay="0.2s"
          features={['4 efficiency clusters', 'Automatic labeling', 'Resource segmentation']}
          result={result?.clustering}
        />
        <ModelCard
          icon={AlertTriangle}
          title="Anomaly Detection"
          algorithm="Isolation Forest"
          description="Identifies unusual spending patterns and cost anomalies"
          color="#f43f5e"
          delay="0.3s"
          features={['Outlier detection', 'Anomaly scoring', 'Cost spike alerts']}
          result={result?.anomaly_detection}
        />
      </div>

      {/* Training Button & Progress */}
      <div className="glass-card animate-fade-in-up" style={{ padding: 32, textAlign: 'center', animationDelay: '0.4s', opacity: 0 }}>
        {!training && !result && (
          <>
            <div style={{
              width: 80, height: 80, borderRadius: 20, margin: '0 auto 20px',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.15))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(99,102,241,0.2)',
            }}>
              <Brain size={36} color="#6366f1" />
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Ready to Train</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, maxWidth: 480, margin: '0 auto 24px' }}>
              This will train all three ML models on your dataset. Training typically takes 5-15 seconds.
            </p>
            <button className="btn-primary" onClick={handleTrain} style={{ padding: '14px 48px', fontSize: 16 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Play size={18} /> Start Training
              </span>
            </button>
          </>
        )}

        {training && (
          <div style={{ maxWidth: 500, margin: '0 auto' }}>
            <div className="animate-float" style={{ marginBottom: 24 }}>
              <Brain size={48} color="#6366f1" />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Training in Progress...</h3>
            <div className="progress-bar" style={{ marginBottom: 12, height: 8 }}>
              <div className="progress-bar-fill" style={{
                width: `${Math.min(progress, 100)}%`,
                background: 'var(--gradient-primary)',
              }} />
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              {progress < 30 ? 'Training Cost Prediction (Linear Regression)...' :
               progress < 60 ? 'Training Efficiency Clusters (K-Means)...' :
               progress < 90 ? 'Training Anomaly Detection (Isolation Forest)...' :
               'Finalizing...'}
            </p>
          </div>
        )}

        {result && !training && (
          <div>
            <div style={{
              width: 60, height: 60, borderRadius: 20, margin: '0 auto 16px',
              background: 'rgba(16, 185, 129, 0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}>
              <CheckCircle2 size={28} color="#10b981" />
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: '#10b981' }}>
              Training Complete!
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
              All models are trained and ready for predictions
            </p>
            <button className="btn-secondary" onClick={handleTrain} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <RefreshCw size={14} /> Retrain Models
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {result && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginTop: 24 }}>
          {/* Regression Metrics */}
          <div className="glass-card animate-scale-in" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Target size={18} color="#6366f1" />
              <h4 style={{ fontSize: 14, fontWeight: 700 }}>Prediction Accuracy</h4>
            </div>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 48, fontWeight: 800, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {result.regression?.accuracy}%
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>R² Score</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <MetricRow label="MAE" value={`$${result.regression?.mae}`} />
              <MetricRow label="R² Score" value={result.regression?.r2_score} />
            </div>
          </div>

          {/* Clustering Metrics */}
          <div className="glass-card animate-scale-in" style={{ padding: 24, animationDelay: '0.1s', opacity: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Network size={18} color="#10b981" />
              <h4 style={{ fontSize: 14, fontWeight: 700 }}>Cluster Analysis</h4>
            </div>
            {result.clustering?.distribution?.map((cluster, i) => (
              <div key={i} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' }}>{cluster.label_display || cluster.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{cluster.count}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{
                    width: `${(cluster.count / 5500) * 100}%`,
                    background: ['#f43f5e', '#f59e0b', '#10b981', '#6366f1'][i],
                  }} />
                </div>
              </div>
            ))}
          </div>

          {/* Anomaly Metrics */}
          <div className="glass-card animate-scale-in" style={{ padding: 24, animationDelay: '0.2s', opacity: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <AlertTriangle size={18} color="#f43f5e" />
              <h4 style={{ fontSize: 14, fontWeight: 700 }}>Anomaly Detection</h4>
            </div>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 48, fontWeight: 800, color: '#f43f5e' }}>
                {result.anomaly_detection?.anomalies}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>Anomalies Found</div>
            </div>
            <MetricRow label="Detection Rate" value={`${result.anomaly_detection?.percentage}%`} />
            <div style={{ marginTop: 8 }}>
              <MetricRow label="Algorithm" value="Isolation Forest" />
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="glass-card animate-scale-in" style={{
          padding: '16px 24px', marginTop: 24,
          borderLeft: '3px solid #f43f5e',
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <AlertTriangle size={18} color="#f43f5e" />
          <span style={{ color: '#fb7185', fontSize: 14 }}>{error}</span>
        </div>
      )}
    </div>
  );
}

function ModelCard({ icon: Icon, title, algorithm, description, color, delay, features, result }) {
  const hasResult = !!result;
  return (
    <div className="glass-card animate-fade-in-up" style={{ padding: 24, animationDelay: delay, opacity: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: `rgba(${hexToRgb(color)}, 0.12)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid rgba(${hexToRgb(color)}, 0.25)`,
        }}>
          <Icon size={20} color={color} />
        </div>
        <div>
          <h4 style={{ fontSize: 14, fontWeight: 700 }}>{title}</h4>
          <span className="badge badge-info" style={{ fontSize: 10 }}>{algorithm}</span>
        </div>
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.5 }}>{description}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {features.map(f => (
          <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            <Zap size={10} color={color} />{f}
          </div>
        ))}
      </div>
      {hasResult && (
        <div style={{ marginTop: 12, padding: 8, background: 'rgba(16,185,129,0.05)', borderRadius: 8, textAlign: 'center' }}>
          <CheckCircle2 size={14} color="#10b981" style={{ marginBottom: 2 }} />
          <span style={{ fontSize: 11, color: '#10b981', fontWeight: 600, marginLeft: 4 }}>Trained</span>
        </div>
      )}
    </div>
  );
}

function MetricRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1], 16)}, ${parseInt(r[2], 16)}, ${parseInt(r[3], 16)}` : '99, 102, 241';
}
