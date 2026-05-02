/**
 * ═══════════════════════════════════════════════════════════════
 *  CloudOptima — AI-Driven Cloud Cost Optimization
 *  Main Application Component
 *  Uses ML to predict costs, detect anomalies, and optimize
 * ═══════════════════════════════════════════════════════════════
 */
import { useState, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import DataUpload from './pages/DataUpload';
import MLTraining from './pages/MLTraining';
import Predictions from './pages/Predictions';
import Clusters from './pages/Clusters';
import Anomalies from './pages/Anomalies';
import Recommendations from './pages/Recommendations';
import Reports from './pages/Reports';
import Optimizer from './pages/Optimizer';
import { CurrencyProvider, useCurrency } from './context/CurrencyContext';

export default function App() {
  return (
    <CurrencyProvider>
      <AppShell />
    </CurrencyProvider>
  );
}

function AppShell() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dataKey, setDataKey] = useState(0);
  const [modelsKey, setModelsKey] = useState(0);
  const { currencies, currency, setCurrency } = useCurrency();

  // Callback to refresh dependent pages
  const handleDataLoaded = useCallback(() => {
    setDataKey(prev => prev + 1);
  }, []);

  const handleModelsReady = useCallback(() => {
    setModelsKey(prev => prev + 1);
  }, []);

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard key={`dash-${dataKey}-${modelsKey}`} />;
      case 'upload':
        return <DataUpload onDataLoaded={handleDataLoaded} />;
      case 'training':
        return <MLTraining key={`train-${dataKey}`} onModelsReady={handleModelsReady} />;
      case 'predictions':
        return <Predictions key={`pred-${modelsKey}`} />;
      case 'clusters':
        return <Clusters key={`clust-${modelsKey}`} />;
      case 'anomalies':
        return <Anomalies key={`anom-${modelsKey}`} />;
      case 'recommendations':
        return <Recommendations key={`rec-${modelsKey}`} />;
      case 'optimizer':
        return <Optimizer key={`opt-${modelsKey}`} />;
      case 'reports':
        return <Reports key={`rep-${modelsKey}`} />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <main style={{
        flex: 1,
        marginLeft: 260,
        padding: '32px 40px',
        minHeight: '100vh',
        transition: 'margin-left 0.3s ease',
      }}>
        <div className="page-container">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Currency</span>
              <select
                value={currency.code}
                onChange={(e) => setCurrency(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  fontSize: 12,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                {currencies.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.code} - {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {renderPage()}
        </div>

        {/* Footer */}
        <footer style={{
          marginTop: 60,
          padding: '24px 0',
          borderTop: '1px solid var(--border-color)',
          textAlign: 'center',
          fontSize: 12,
          color: 'var(--text-muted)',
        }}>
          <p>CloudOptima — AI-Driven Cloud Cost Optimization using Machine Learning in Microsoft Azure</p>
        </footer>
      </main>
    </div>
  );
}
