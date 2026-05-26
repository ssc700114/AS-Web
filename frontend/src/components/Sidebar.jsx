import React from 'react'
import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/', icon: '🏠', label: '대시보드' },
  { path: '/equipment', icon: '⚙️', label: '설비 관리' },
  { path: '/analysis', icon: '🔍', label: '데이터 분석' },
  { path: '/charts', icon: '📊', label: '차트 분석' },
  { path: '/reports', icon: '📋', label: '보고서' },
  { path: '/chat', icon: '🤖', label: 'AI 채팅' },
  { path: '/settings', icon: '⚙️', label: '설정' },
]

export default function Sidebar({ isOpen, onToggle, systemStatus }) {
  const location = useLocation()

  return (
    <aside style={{
      position: 'fixed', left: 0, top: 0, bottom: 0,
      width: isOpen ? '260px' : '70px',
      background: '#0f172a',
      borderRight: '1px solid #1e293b',
      transition: 'width 0.3s ease',
      zIndex: 100,
      overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 16px',
        borderBottom: '1px solid #1e293b',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: 'linear-gradient(135deg, #1d4ed8, #06b6d4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, flexShrink: 0,
          boxShadow: '0 0 15px rgba(6,182,212,0.4)',
        }}>🏭</div>
        {isOpen && (
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.2 }}>
              Smart Factory
            </div>
            <div style={{ fontSize: 11, color: '#06b6d4' }}>AI 설비 관리 시스템</div>
          </div>
        )}
        <button
          onClick={onToggle}
          style={{
            marginLeft: 'auto', background: 'none', border: 'none',
            color: '#64748b', cursor: 'pointer', fontSize: 20, flexShrink: 0,
          }}
        >
          {isOpen ? '◀' : '▶'}
        </button>
      </div>

      {/* LLM Status */}
      {isOpen && (
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #1e293b' }}>
          <div style={{ 
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#1e293b', borderRadius: 8, padding: '8px 12px',
          }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: systemStatus?.connected ? '#22c55e' : '#ef4444',
              animation: systemStatus?.connected ? 'none' : 'pulse 1.5s infinite',
            }} />
            <div style={{ fontSize: 12 }}>
              <div style={{ color: '#f1f5f9', fontWeight: 600 }}>LLM 엔진</div>
              <div style={{ color: '#94a3b8' }}>
                {systemStatus?.model || systemStatus?.provider || 'Connecting...'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        {navItems.map(item => {
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              title={!isOpen ? item.label : ''}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '11px 12px', borderRadius: 8, marginBottom: 4,
                textDecoration: 'none',
                background: isActive 
                  ? 'linear-gradient(135deg, rgba(29,78,216,0.4), rgba(6,182,212,0.2))' 
                  : 'transparent',
                color: isActive ? '#60a5fa' : '#94a3b8',
                borderLeft: isActive ? '3px solid #3b82f6' : '3px solid transparent',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap', overflow: 'hidden',
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#1e293b' }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
            >
              <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
              {isOpen && (
                <span style={{ fontSize: 14, fontWeight: isActive ? 600 : 400 }}>
                  {item.label}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      {isOpen && (
        <div style={{ 
          padding: '12px 16px', borderTop: '1px solid #1e293b',
          fontSize: 11, color: '#475569', textAlign: 'center',
        }}>
          Smart Factory AI v1.0.0<br />
          Local LLM Powered
        </div>
      )}
    </aside>
  )
}
