/**
 * Sidebar Navigation Component
 * Animated sidebar with glassmorphism styling
 */
import { useState } from 'react';
import {
  LayoutDashboard, Upload, Brain, TrendingUp, Network,
  AlertTriangle, Lightbulb, BarChart3, ChevronLeft,
  ChevronRight, Zap, Cloud, SlidersHorizontal
} from 'lucide-react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, color: '#3b82f6' },
  { id: 'upload', label: 'Data Upload', icon: Upload, color: '#0ea5e9' },
  { id: 'training', label: 'ML Training', icon: Brain, color: '#8b5cf6' },
  { id: 'predictions', label: 'Predictions', icon: TrendingUp, color: '#10b981' },
  { id: 'clusters', label: 'Clusters', icon: Network, color: '#f59e0b' },
  { id: 'anomalies', label: 'Anomalies', icon: AlertTriangle, color: '#ef4444' },
  { id: 'recommendations', label: 'Recommendations', icon: Lightbulb, color: '#06b6d4' },
  { id: 'optimizer', label: 'Optimizer', icon: SlidersHorizontal, color: '#14b8a6' },
  { id: 'reports', label: 'Reports', icon: BarChart3, color: '#7c3aed' },
];

export default function Sidebar({ activeTab, onTabChange }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className="glass-card-static animate-slide-in-left"
      style={{
        width: collapsed ? 72 : 260,
        minHeight: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        borderRadius: 0,
        borderRight: '1px solid var(--border-color)',
        borderTop: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
        background: 'linear-gradient(180deg, #0a0a0a 0%, #000000 100%)',
        backdropFilter: 'blur(15px)',
        boxShadow: '2px 0 12px rgba(59, 130, 246, 0.1)',
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: collapsed ? '20px 12px' : '24px 20px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          minHeight: 72,
          background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)',
          transition: 'all 0.3s ease',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'var(--gradient-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: 'var(--shadow-lg)',
            animation: 'bounce-in 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
          }}
        >
          <Cloud size={24} color="white" style={{ animation: 'float 3s ease-in-out infinite' }} />
        </div>
        {!collapsed && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              CloudOptima
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              AI Cost Engine
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {navItems.map((item, index) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className="animate-fade-in"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: collapsed ? '14px 16px' : '12px 16px',
                borderRadius: 10,
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                background: isActive ? `linear-gradient(135deg, ${item.color}15 0%, ${item.color}05 100%)` : 'transparent',
                color: isActive ? item.color : 'var(--text-secondary)',
                fontWeight: isActive ? 700 : 500,
                fontSize: 13,
                textAlign: 'left',
                width: '100%',
                position: 'relative',
                animationDelay: `${index * 0.05}s`,
                justifyContent: collapsed ? 'center' : 'flex-start',
                boxShadow: isActive ? `inset 0 0 12px ${item.color}08` : 'none',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = `linear-gradient(135deg, #1a1a1a 0%, #0f0f0f 100%)`;
                  e.currentTarget.style.color = 'var(--text-primary)';
                  e.currentTarget.style.transform = 'translateX(4px)';
                  e.currentTarget.style.borderLeft = '2px solid var(--color-indigo)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.transform = 'translateX(0)';
                  e.currentTarget.style.borderLeft = 'none';
                }
              }}
            >
              {isActive && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 4,
                    height: 24,
                    borderRadius: '0 4px 4px 0',
                    background: item.color,
                    boxShadow: `0 0 12px ${item.color}60`,
                    animation: 'slideInLeft 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                />
              )}
              <Icon size={18} style={{ flexShrink: 0, transition: 'transform 0.3s ease' }} />
              {!collapsed && <span style={{ transition: 'all 0.2s ease' }}>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border-color)' }}>
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            width: '100%',
            padding: '10px',
            borderRadius: 10,
            border: '1px solid var(--border-color)',
            background: 'transparent',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontSize: 12,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-indigo)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; }}
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> <span>Collapse</span></>}
        </button>
      </div>
    </aside>
  );
}

// Helper to convert hex to RGB
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '99, 102, 241';
}
