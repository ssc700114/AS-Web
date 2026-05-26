import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, ReferenceLine, Cell, AreaChart, Area 
} from 'recharts'

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [equipment, setEquipment] = useState([])
  const [loading, setLoading] = useState(true)
  const [trendData, setTrendData] = useState({})
  const [selectedEq, setSelectedEq] = useState('EQ-001')

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    loadTrendData(selectedEq)
  }, [selectedEq])

  async function loadData() {
    try {
      const [sumRes, eqRes] = await Promise.all([
        axios.get('/api/analysis/summary'),
        axios.get('/api/equipment'),
      ])
      setSummary(sumRes.data)
      setEquipment(eqRes.data.equipment || [])
    } catch (e) {
      console.error('Failed to load data:', e)
    } finally {
      setLoading(false)
    }
  }

  async function loadTrendData(eqId) {
    try {
      const res = await axios.get(`/api/charts/trend/${eqId}/temperature?hours=12`)
      const raw = res.data
      const formatted = raw.timestamps?.map((t, i) => ({
        time: new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        value: raw.values?.[i],
      })) || []
      setTrendData(prev => ({ ...prev, [eqId]: formatted }))
    } catch (e) {}
  }

  const StatusCard = ({ icon, label, value, color, subtitle }) => (
    <div className="card" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
      <div style={{ 
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: color === 'green' ? '#22c55e' : color === 'yellow' ? '#eab308' : 
                    color === 'red' ? '#ef4444' : '#3b82f6'
      }} />
      <div style={{ fontSize: 36, marginBottom: 8 }}>{icon}</div>
      <div style={{ 
        fontSize: 40, fontWeight: 800, 
        color: color === 'green' ? '#4ade80' : color === 'yellow' ? '#fbbf24' : 
               color === 'red' ? '#f87171' : '#60a5fa'
      }}>
        {value}
      </div>
      <div style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>{label}</div>
      {subtitle && <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{subtitle}</div>}
    </div>
  )

  const HealthBar = ({ score }) => {
    const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ 
          flex: 1, height: 8, background: '#1e293b', borderRadius: 4, overflow: 'hidden'
        }}>
          <div style={{ 
            width: `${score}%`, height: '100%', background: color, borderRadius: 4,
            transition: 'width 1s ease',
          }} />
        </div>
        <span style={{ color, fontWeight: 700, fontSize: 14, minWidth: 42 }}>{score?.toFixed(0)}%</span>
      </div>
    )
  }

  if (loading) return (
    <div style={{ 
      display: 'flex', alignItems: 'center', justifyContent: 'center', 
      minHeight: '100vh', flexDirection: 'column', gap: 16 
    }}>
      <div style={{ fontSize: 48 }}>🏭</div>
      <div style={{ color: '#94a3b8', fontSize: 16 }}>데이터 로딩 중...</div>
    </div>
  )

  return (
    <div style={{ padding: 24, maxWidth: 1600 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 6 }}>
          <span className="gradient-text">🏭 스마트 공장 AI 대시보드</span>
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14 }}>
          실시간 설비 모니터링 · 예측 보전 · 이상 탐지 | 
          마지막 업데이트: {new Date().toLocaleString('ko-KR')}
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
        gap: 16, marginBottom: 28 
      }}>
        <StatusCard icon="⚙️" label="총 관리 설비" value={summary?.total_equipment || 8} color="blue" subtitle="대" />
        <StatusCard icon="💚" label="평균 건강도" value={`${summary?.average_health?.toFixed(0) || 85}%`} color="green" subtitle="정상 범위" />
        <StatusCard icon="🔴" label="긴급 정비" value={summary?.critical || 0} color="red" subtitle="즉시 조치 필요" />
        <StatusCard icon="🟡" label="예방 정비" value={summary?.warning || 0} color="yellow" subtitle="일정 수립 필요" />
        <StatusCard icon="🟢" label="정상 운전" value={summary?.normal || 6} color="green" subtitle="대" />
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Equipment Health */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            ⚙️ 설비 건강도 현황
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {equipment.slice(0, 6).map(eq => (
              <div 
                key={eq.equipment_id}
                style={{ 
                  cursor: 'pointer',
                  padding: 12, borderRadius: 8,
                  background: selectedEq === eq.equipment_id ? 'rgba(29,78,216,0.2)' : '#1e293b',
                  border: `1px solid ${selectedEq === eq.equipment_id ? '#3b82f6' : 'transparent'}`,
                  transition: 'all 0.2s',
                }}
                onClick={() => setSelectedEq(eq.equipment_id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{eq.name}</span>
                    <span style={{ 
                      marginLeft: 8, fontSize: 11, color: '#64748b',
                      background: '#1e293b', padding: '2px 6px', borderRadius: 4,
                    }}>{eq.equipment_id}</span>
                  </div>
                  <span className={`badge badge-${eq.status === 'critical' ? 'critical' : eq.status === 'warning' ? 'warning' : 'normal'}`}>
                    {eq.status === 'critical' ? '🔴 긴급' : eq.status === 'warning' ? '🟡 주의' : '🟢 정상'}
                  </span>
                </div>
                <HealthBar score={eq.health_score || 85} />
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>{eq.location}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Trend Chart */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            📈 실시간 온도 트렌드
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>({selectedEq})</span>
          </h2>
          <p style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>최근 12시간 데이터</p>
          
          {trendData[selectedEq] && trendData[selectedEq].length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={trendData[selectedEq]}>
                <defs>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#475569" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis stroke="#475569" tick={{ fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelStyle={{ color: '#94a3b8' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <ReferenceLine y={100} stroke="#ef4444" strokeDasharray="4 4" label={{ value: '임계값', fill: '#ef4444', fontSize: 11 }} />
                <Area type="monotone" dataKey="value" stroke="#3b82f6" fill="url(#tempGrad)" strokeWidth={2} dot={false} name="온도 (°C)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}>
              데이터 로딩 중...
            </div>
          )}
        </div>
      </div>

      {/* Alerts */}
      {summary?.alerts && summary.alerts.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>⚠️ 활성 알림</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
            {summary.alerts.map((alert, i) => (
              <div key={i} style={{
                padding: 14, borderRadius: 8, 
                background: alert.severity === 'critical' ? 'rgba(239,68,68,0.1)' : 'rgba(234,179,8,0.1)',
                border: `1px solid ${alert.severity === 'critical' ? 'rgba(239,68,68,0.3)' : 'rgba(234,179,8,0.3)'}`,
                display: 'flex', gap: 12, alignItems: 'flex-start',
              }}>
                <span style={{ fontSize: 20 }}>{alert.severity === 'critical' ? '🚨' : '⚠️'}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
                    {alert.name} ({alert.equipment_id})
                  </div>
                  <div style={{ fontSize: 13, color: '#94a3b8' }}>{alert.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Action Buttons */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {[
          { label: '🤖 AI 채팅', href: '/chat', color: '#1d4ed8' },
          { label: '📊 분석 차트', href: '/charts', color: '#0e7490' },
          { label: '📋 보고서 생성', href: '/reports', color: '#059669' },
          { label: '⚙️ 설비 상세', href: '/equipment', color: '#7c3aed' },
        ].map(btn => (
          <a key={btn.href} href={btn.href} style={{
            padding: '12px 20px', borderRadius: 8,
            background: `${btn.color}22`, border: `1px solid ${btn.color}44`,
            color: '#f1f5f9', textDecoration: 'none', fontSize: 14, fontWeight: 500,
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = `${btn.color}44`}
          onMouseLeave={e => e.currentTarget.style.background = `${btn.color}22`}
          >
            {btn.label}
          </a>
        ))}
      </div>
    </div>
  )
}
