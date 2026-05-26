import React, { useState, useEffect } from 'react'
import axios from 'axios'

export default function Equipment() {
  const [equipment, setEquipment] = useState([])
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    axios.get('/api/equipment')
      .then(r => { setEquipment(r.data.equipment || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  async function loadDetail(eq) {
    setSelected(eq)
    setDetailLoading(true)
    try {
      const res = await axios.get(`/api/equipment/${eq.equipment_id}`)
      setDetail(res.data)
    } catch (e) {}
    finally { setDetailLoading(false) }
  }

  const StatusIcon = ({ status }) => ({
    critical: '🔴', warning: '🟡', normal: '🟢', offline: '⚫'
  }[status] || '⚪')

  const MetricRow = ({ label, data, unit = '' }) => {
    if (!data) return null
    const trend = data.trend === 'increasing' ? '↑' : data.trend === 'decreasing' ? '↓' : '→'
    const trendColor = data.trend === 'increasing' ? '#f87171' : data.trend === 'decreasing' ? '#4ade80' : '#94a3b8'
    return (
      <div style={{ 
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '8px 0', borderBottom: '1px solid #1e293b',
      }}>
        <span style={{ fontSize: 13, color: '#94a3b8' }}>{label}</span>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontWeight: 700, color: '#f1f5f9' }}>
            {data.current?.toFixed(2)}{unit}
          </span>
          <span style={{ marginLeft: 8, color: trendColor, fontSize: 12 }}>
            {trend} ({data.mean?.toFixed(1)} avg)
          </span>
        </div>
      </div>
    )
  }

  const HealthRing = ({ score }) => {
    const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'
    const r = 40
    const circumference = 2 * Math.PI * r
    const progress = circumference - (score / 100) * circumference
    return (
      <div style={{ position: 'relative', width: 100, height: 100 }}>
        <svg width="100" height="100" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="50" cy="50" r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
          <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={progress} strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1.5s ease' }}
          />
        </svg>
        <div style={{ 
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: 18, fontWeight: 800, color }}>{score?.toFixed(0)}</span>
          <span style={{ fontSize: 10, color: '#64748b' }}>%</span>
        </div>
      </div>
    )
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: '#64748b' }}>
      데이터 로딩 중...
    </div>
  )

  return (
    <div style={{ padding: 24, display: 'flex', gap: 20, maxWidth: 1600 }}>
      {/* Equipment List */}
      <div style={{ width: 340, flexShrink: 0 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>
          <span className="gradient-text">⚙️ 설비 관리</span>
        </h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {equipment.map(eq => (
            <div
              key={eq.equipment_id}
              className="card"
              style={{ 
                cursor: 'pointer', padding: 16,
                border: `1px solid ${selected?.equipment_id === eq.equipment_id ? '#3b82f6' : '#334155'}`,
                background: selected?.equipment_id === eq.equipment_id ? 'rgba(29,78,216,0.15)' : '#1e293b',
              }}
              onClick={() => loadDetail(eq)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <StatusIcon status={eq.status} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{eq.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{eq.equipment_id} · {eq.location}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ flex: 1, height: 6, background: '#0f172a', borderRadius: 3 }}>
                  <div style={{
                    width: `${eq.health_score || 85}%`, height: '100%', borderRadius: 3,
                    background: eq.health_score >= 80 ? '#22c55e' : eq.health_score >= 60 ? '#eab308' : '#ef4444',
                  }} />
                </div>
                <span style={{ 
                  fontSize: 12, fontWeight: 700,
                  color: eq.health_score >= 80 ? '#4ade80' : eq.health_score >= 60 ? '#fbbf24' : '#f87171'
                }}>{eq.health_score?.toFixed(0)}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Equipment Detail */}
      <div style={{ flex: 1 }}>
        {!selected ? (
          <div style={{ 
            height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: 16, color: '#475569',
          }}>
            <span style={{ fontSize: 64 }}>⚙️</span>
            <p>왼쪽에서 설비를 선택하세요</p>
          </div>
        ) : detailLoading ? (
          <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
            분석 중...
          </div>
        ) : detail ? (
          <div>
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
                <HealthRing score={detail.predictive_maintenance?.overall_health_score || 85} />
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{selected.name}</h2>
                  <p style={{ color: '#64748b', marginBottom: 12 }}>{selected.equipment_id} · {selected.location}</p>
                  <div style={{ 
                    padding: 12, background: '#0f172a', borderRadius: 8,
                    fontSize: 14, borderLeft: `3px solid ${
                      detail.predictive_maintenance?.priority === 'critical' ? '#ef4444' :
                      detail.predictive_maintenance?.priority === 'warning' ? '#eab308' : '#22c55e'
                    }`,
                  }}>
                    {detail.predictive_maintenance?.recommendation}
                  </div>
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {/* Statistics */}
              <div className="card">
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#60a5fa' }}>
                  📊 센서 현재값
                </h3>
                <MetricRow label="온도" data={detail.statistics?.temperature} unit="°C" />
                <MetricRow label="진동" data={detail.statistics?.vibration} unit=" mm/s" />
                <MetricRow label="압력" data={detail.statistics?.pressure} unit=" bar" />
                <MetricRow label="전류" data={detail.statistics?.current} unit=" A" />
                <MetricRow label="소음" data={detail.statistics?.noise} unit=" dB" />
              </div>

              {/* Anomaly */}
              <div className="card">
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#60a5fa' }}>
                  🔍 이상 탐지 결과
                </h3>
                {detail.anomaly_detection && (
                  <>
                    <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                      <div style={{ background: '#0f172a', borderRadius: 8, padding: 12, flex: 1, textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 800, color: '#f87171' }}>
                          {detail.anomaly_detection.anomaly_count}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>이상 감지</div>
                      </div>
                      <div style={{ background: '#0f172a', borderRadius: 8, padding: 12, flex: 1, textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 800, color: '#fbbf24' }}>
                          {detail.anomaly_detection.anomaly_rate?.toFixed(1)}%
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>이상률</div>
                      </div>
                    </div>
                    <span className={`badge badge-${detail.anomaly_detection.status === 'critical' ? 'critical' : detail.anomaly_detection.status === 'warning' ? 'warning' : 'normal'}`}>
                      {detail.anomaly_detection.status === 'critical' ? '🔴 이상 감지' : 
                       detail.anomaly_detection.status === 'warning' ? '🟡 주의' : '🟢 정상'}
                    </span>
                    {detail.anomaly_detection.anomalies?.length > 0 && (
                      <div style={{ marginTop: 12 }}>
                        <p style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>최근 이상 감지:</p>
                        {detail.anomaly_detection.anomalies.slice(0, 3).map((a, i) => (
                          <div key={i} style={{ fontSize: 12, color: '#f87171', marginBottom: 4 }}>
                            🚨 {new Date(a.timestamp).toLocaleString('ko-KR')} - 온도 {a.temperature?.toFixed(1)}°C
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Prediction */}
              <div className="card" style={{ gridColumn: '1 / -1' }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#60a5fa' }}>
                  🔮 예측 정비 분석
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
                  {detail.predictive_maintenance?.metrics && Object.entries(detail.predictive_maintenance.metrics).map(([key, metric]) => (
                    <div key={key} style={{ background: '#0f172a', borderRadius: 8, padding: 14 }}>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>
                        {key === 'temperature' ? '온도' : key === 'vibration' ? '진동' : '전류'}
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', marginBottom: 4 }}>
                        {metric.current?.toFixed(1)}{metric.unit}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                        임계값: {metric.threshold}{metric.unit}
                      </div>
                      <div style={{ height: 6, background: '#1e293b', borderRadius: 3 }}>
                        <div style={{
                          width: `${Math.min(metric.current / metric.threshold * 100, 100)}%`,
                          height: '100%', borderRadius: 3,
                          background: metric.health_score > 30 ? '#22c55e' : metric.health_score > 10 ? '#eab308' : '#ef4444',
                        }} />
                      </div>
                      {metric.days_to_threshold && (
                        <div style={{ fontSize: 12, color: '#fbbf24', marginTop: 6 }}>
                          ⏱ 약 {metric.days_to_threshold}일 후 임계값 도달 예상
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
