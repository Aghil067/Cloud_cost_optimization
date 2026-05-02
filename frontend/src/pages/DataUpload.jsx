/**
 * Data Upload Page — CSV upload with drag & drop
 * Includes dataset generation and comprehensive data preview
 */
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileSpreadsheet, Database, CheckCircle2, AlertCircle, Sparkles, Eye, BarChart3, Activity, MapPin } from 'lucide-react';
import { uploadCSV, generateDataset } from '../services/api';

export default function DataUpload({ onDataLoaded }) {
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadCSV(file);
      if (res.success) {
        setResult(res);
        onDataLoaded?.();
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }, [onDataLoaded]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
    disabled: uploading,
  });

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await generateDataset();
      if (res.success) {
        setResult(res);
        onDataLoaded?.();
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 6 }}>
          Data Upload
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
          Upload your Azure cloud usage CSV or generate sample data
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Upload Zone */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 32, animationDelay: '0.1s', opacity: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <Upload size={20} color="#6366f1" />
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Upload CSV File</h3>
          </div>
          <div
            {...getRootProps()}
            className={`dropzone ${isDragActive ? 'active' : ''}`}
            style={{
              opacity: uploading ? 0.5 : 1,
              cursor: uploading ? 'wait' : 'pointer',
            }}
          >
            <input {...getInputProps()} />
            <div style={{ marginBottom: 16 }}>
              {uploading ? (
                <div className="spinner" style={{ margin: '0 auto' }} />
              ) : (
                <FileSpreadsheet size={48} color="#6366f1" style={{ opacity: 0.6 }} />
              )}
            </div>
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
              {uploading ? 'Uploading...' : isDragActive ? 'Drop your CSV here' : 'Drag & drop CSV file'}
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              or click to browse • Max file size: 50MB
            </p>
          </div>

          {/* Required columns info */}
          <div style={{ marginTop: 16, padding: 16, background: 'rgba(99,102,241,0.05)', borderRadius: 10, border: '1px solid rgba(99,102,241,0.1)' }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Required Columns:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {['resource_id', 'vm_type', 'cpu_usage', 'memory_usage', 'disk_usage', 'network_in', 'network_out', 'uptime_hours', 'region', 'cost_per_hour', 'total_cost', 'timestamp'].map(col => (
                <span key={col} className="badge badge-info" style={{ fontSize: 10 }}>{col}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Generate Dataset */}
        <div className="glass-card animate-fade-in-up" style={{ padding: 32, animationDelay: '0.2s', opacity: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <Sparkles size={20} color="#a855f7" />
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Generate Sample Data</h3>
          </div>
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{
              width: 80, height: 80, borderRadius: 20, margin: '0 auto 20px',
              background: 'linear-gradient(135deg, rgba(168,85,247,0.15), rgba(99,102,241,0.15))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(168,85,247,0.2)',
            }}>
              <Database size={36} color="#a855f7" />
            </div>
            <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Synthetic Azure Dataset</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24, maxWidth: 320, margin: '0 auto 24px' }}>
              Generate 5,500+ realistic records with Azure VM types, pricing, anomalies, and idle resources
            </p>
            <button
              className="btn-primary"
              onClick={handleGenerate}
              disabled={generating}
              style={{ width: '100%', padding: '14px 24px', fontSize: 15 }}
            >
              {generating ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <div className="spinner-sm" /> Generating...
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Sparkles size={16} /> Generate Dataset
                </span>
              )}
            </button>
          </div>

          {/* Features list */}
          <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              'Azure VM pricing', 'Multiple regions',
              'Idle resources', 'Cost anomalies',
              '12 VM types', 'Time series data'
            ].map(feature => (
              <div key={feature} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                <CheckCircle2 size={12} color="#10b981" />
                {feature}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="glass-card animate-scale-in" style={{
          padding: '16px 24px', marginBottom: 24,
          borderLeft: '3px solid #f43f5e',
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <AlertCircle size={18} color="#f43f5e" />
          <span style={{ color: '#fb7185', fontSize: 14 }}>{error}</span>
        </div>
      )}

      {/* Result Preview */}
      {result && (
        <div className="glass-card animate-scale-in" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <CheckCircle2 size={22} color="#10b981" />
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Dataset Ready</h3>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {result.rows?.toLocaleString()} records • {result.columns?.length} columns
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 0 }}>
            {[
              { id: 'summary', label: 'Summary', icon: BarChart3 },
              { id: 'distributions', label: 'Distributions', icon: Activity },
              { id: 'data', label: 'Data Preview', icon: Eye },
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '12px 16px',
                    border: 'none',
                    background: 'transparent',
                    fontSize: 14,
                    fontWeight: activeTab === tab.id ? 700 : 500,
                    color: activeTab === tab.id ? '#6366f1' : 'var(--text-muted)',
                    cursor: 'pointer',
                    borderBottom: activeTab === tab.id ? '2px solid #6366f1' : 'transparent',
                    transition: 'all 0.3s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Icon size={14} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Summary Tab */}
          {activeTab === 'summary' && result.stats && (
            <div style={{ animation: 'fadeIn 0.3s' }}>
              {/* Cost Stats */}
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>💰 Cost Analysis</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <StatCard label="Total Cost" value={`$${result.stats.total_cost?.toLocaleString(undefined, {maxFractionDigits: 2})}`} color="#6366f1" />
                  <StatCard label="Avg Cost/Record" value={`$${result.stats.avg_cost?.toFixed(2)}`} color="#a855f7" />
                  <StatCard label="Max Cost" value={`$${result.stats.max_cost?.toFixed(2)}`} color="#f59e0b" />
                  <StatCard label="Min Cost" value={`$${result.stats.min_cost?.toFixed(2)}`} color="#10b981" />
                </div>
              </div>

              {/* Usage Stats */}
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>📊 Resource Usage</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <StatCard label="Avg CPU Usage" value={`${result.stats.avg_cpu}%`} color="#ef4444" />
                  <StatCard label="Avg Memory Usage" value={`${result.stats.avg_memory}%`} color="#3b82f6" />
                  <StatCard label="Avg Disk Usage" value={`${result.stats.avg_disk}%`} color="#8b5cf6" />
                </div>
              </div>

              {/* Infrastructure Stats */}
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>🏗️ Infrastructure</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <StatCard label="Unique Resources" value={result.stats.unique_resources} color="#6366f1" />
                  <StatCard label="VM Types" value={result.stats.unique_vms} color="#a855f7" />
                  <StatCard label="Regions" value={result.stats.regions} color="#06b6d4" />
                  <StatCard label="Departments" value={result.stats.departments} color="#ec4899" />
                </div>
              </div>

              {/* Cost by Behavior */}
              {result.stats.cost_by_behavior && (
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>🎯 Cost by Resource Behavior</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                    {Object.entries(result.stats.cost_by_behavior).map(([behavior, data]) => (
                      <div key={behavior} style={{ padding: 16, background: 'rgba(59, 130, 246, 0.08)', borderRadius: 10, border: '1px solid rgba(59, 130, 246, 0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontSize: 14, fontWeight: 600, textTransform: 'capitalize' }}>{behavior}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'rgba(99,102,241,0.1)', padding: '2px 8px', borderRadius: 4 }}>{data.count} records</span>
                        </div>
                        <div style={{ fontSize: 20, fontWeight: 700, color: '#6366f1', marginBottom: 4 }}>${data.total.toLocaleString(undefined, {maxFractionDigits: 2})}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Avg: ${data.avg}/record</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Distributions Tab */}
          {activeTab === 'distributions' && result.stats && (
            <div style={{ animation: 'fadeIn 0.3s' }}>
              {/* Behavior Distribution */}
              {result.stats.behavior_distribution && (
                <div style={{ marginBottom: 32 }}>
                  <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Resource Behavior Distribution</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                    {Object.entries(result.stats.behavior_distribution).map(([behavior, count]) => (
                      <DistributionCard
                        key={behavior}
                        label={behavior}
                        count={count}
                        total={result.rows}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Region Distribution */}
              {result.stats.region_distribution && (
                <div style={{ marginBottom: 32 }}>
                  <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>🌍 Regional Distribution</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                    {Object.entries(result.stats.region_distribution)
                      .sort((a, b) => b[1] - a[1])
                      .map(([region, count]) => (
                        <DistributionCard
                          key={region}
                          label={region}
                          count={count}
                          total={result.rows}
                        />
                      ))}
                  </div>
                </div>
              )}

              {/* VM Type Distribution */}
              {result.stats.vm_distribution && (
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>🖥️ VM Type Distribution</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                    {Object.entries(result.stats.vm_distribution)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 8)
                      .map(([vmType, count]) => (
                        <DistributionCard
                          key={vmType}
                          label={vmType}
                          count={count}
                          total={result.rows}
                        />
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Data Tab */}
          {activeTab === 'data' && result.preview && (
            <div style={{ animation: 'fadeIn 0.3s' }}>
              <div style={{ marginBottom: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                Showing first {Math.min(20, result.preview.length)} of {result.rows} records
              </div>
              <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>
                <table className="data-table" style={{ width: '100%' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      {Object.keys(result.preview[0] || {}).map(col => (
                        <th key={col} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', background: 'rgba(59, 130, 246, 0.08)' }}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.preview.map((row, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', hover: { background: 'rgba(99,102,241,0.02)' } }}>
                        {Object.entries(row).map(([key, val], j) => (
                          <td key={j} style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-secondary)' }}>
                            {typeof val === 'number' ? (val % 1 === 0 ? val : val.toFixed(2)) : val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color = '#6366f1' }) {
  return (
    <div style={{ padding: 16, background: 'rgba(59, 130, 246, 0.08)', borderRadius: 10, border: '1px solid rgba(59, 130, 246, 0.1)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function DistributionCard({ label, count, total }) {
  const percentage = ((count / total) * 100).toFixed(1);
  const colors = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#eab308'];
  const colorIndex = label.charCodeAt(0) % colors.length;
  const color = colors[colorIndex];

  return (
    <div style={{ padding: 16, background: 'rgba(59, 130, 246, 0.08)', borderRadius: 10, border: '1px solid rgba(59, 130, 246, 0.1)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'rgba(59, 130, 246, 0.15)', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>{percentage}%</span>
      </div>
      <div style={{ background: 'rgba(59, 130, 246, 0.15)', height: 6, borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          background: color,
          borderRadius: 3,
          transition: 'width 0.3s',
        }} />
      </div>
      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>{count?.toLocaleString()} records</div>
    </div>
  );
}
