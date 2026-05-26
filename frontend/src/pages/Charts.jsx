import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  LineChart, Line, BarChart, Bar, ScatterChart, Scatter, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend,
  AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, Cell
} from 'recharts'

const EQUIPMENTS = ['EQ-001', 'EQ-002', 'EQ-003', 'EQ-004']
const METRICS = [
  { value: 'temperature', label: '온도 (°C)' },
  { value: 'vibration', label: '진동 (mm/s)' },
  { value: 'pressure', label: '압력 (bar)' },
  { value: 'current', label: '전류 (A)' },
  { value: 'voltage', label: '전압 (V)' },
  { value: 'speed', label: '속도 (RPM)' },
  { value: 'noise', label: '소음 (dB)' },
]

export default function Charts() {
  const [activeTab, setActiveTab] = useState('trend')
  const [selectedEq, setSelectedEq] = useState('EQ-001')
  const [selectedMetric, setSelectedMetric] = useState('temperature')
  const [hours, setHours] = useState(24)
  const [chartData, setChartData] = useState(null)
  const [healthData, setHealthData] = useState(null)
  const [anomalyData, setAnomalyData] = useState(null)
  const [gaugeData, setGaugeData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => { loadChartData() }, [activeTab, selectedEq, selectedMetric, hours])
  useEffect(() => { loadHealthChart(); loadGaugeChart() }, [selectedEq])

  async function loadChartData() {
    setLoading(true)
    try {
      if (activeTab === 'trend') {
        const res = await axios.post('/api/charts/generate', {
          chart_type: 'trend', equipment_id: selectedEq, metric: selectedMetric, hours
        })
        setChartData(res.data.chart)
      } else if (activeTab === 'anomaly') {
        const res = await axios.post('/api/charts/generate', {
          chart_type: 'anomaly', equipment_id: selectedEq
        })
        setAnomalyData(res.data.chart)
      } else if (activeTab === 'multi') {
        const res = await axios.post('/api/charts/generate', {
          chart_type: 'multi', equipment_id: selectedEq,
          metrics: ['temperature', 'vibration', 'current'], hours
        })
        setChartData(res.data.chart)
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function loadHealthChart() {
    try {
      const res = await axios.post('/api/charts/generate', { chart_type: 'health' })
      setHealthData(res.data.chart)
    } catch (e) {}
  }

  async function loadGaugeChart() {
    try {
      const res = await axios.post('/api/charts/generate', { chart_type: 'gauge', equipment_id: selectedEq })
      setGaugeData(res.data.chart)
    } catch (e) {}
  }

  const tabs = [
    { id: 'trend', label: '📈 트렌드', desc: '시계열 트렌드' },
    { id: 'health', label: '💚 건강도', desc: '설비별 건강도' },
    { id: 'anomaly', label: '🔍 이상감지', desc: '이상 탐지 산점도' },
    { id: 'multi', label: '🔄 다중지표', desc: '복합 센서 비교' },
    { id: 'gauge', label: '🎯 게이지', desc: '현재 상태' },
  ]

  const GaugeBar = ({ gauge }) => {
    const pct = gauge.ratio
    const color = gauge.status === 'critical' ? '#ef4444' : gauge.status === 'warning' ? '#eab308' : '#22c55e'
    const labels = {
      temperature: '온도', vibration: '진동', current: '전류', pressure: '압력', noise: '소음'
    }
    return (
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{labels[gauge.metric] || gauge.metric}</span>
          <div style={{ textAlign: 'right' }}>
            <span style={{ color, fontWeight: 700, fontSize: 16 }}>{gauge.current}</span>
            <span style={{ fontSize: 12, color: '#64748b' }}> / {gauge.threshold}</span>
          </div>
        </div>
        <div style={{ height: 16, background: '#0f172a', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
          <div style={{
            width: `${Math.min(pct, 100)}%`, height: '100%', background: color,
            borderRadius: 8, transition: 'width 1.5s ease',
            boxShadow: `0 0 10px ${color}80`,
          }} />
          {[70, 90].map(mark => (
            <div key={mark} style={{
              position: 'absolute', left: `${mark}%`, top: 0, bottom: 0,
              width: 2, background: '#334155',
            }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#475569', marginTop: 4 }}>
          <span>0</span>
          <span style={{ color: '#eab308' }}>70% 주의</span>
          <span style={{ color: '#ef4444' }}>90% 위험</span>
          <span>{gauge.threshold}</span>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 1400 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
          <span className="gradient-text">📊 차트 분석</span>
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14 }}>AI 기반 설비 센서 데이터 시각화 분석</p>
      </div>

      {/* Controls */}
      <div style={{ 
        display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20,
        background: '#1e293b', padding: 16, borderRadius: 12, border: '1px solid #334155',
      }}>
        <div>
          <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>설비 선택</label>
          <select
            value={selectedEq}
            onChange={e => setSelectedEq(e.target.value)}
            style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '8px 12px', fontSize: 14 }}
          >
            {EQUIPMENTS.map(eq => <option key={eq} value={eq}>{eq}</option>)}
          </select>
        </div>
        
        {(activeTab === 'trend') && (
          <div>
            <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>센서 지표</label>
            <select
              value={selectedMetric}
              onChange={e => setSelectedMetric(e.target.value)}
              style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '8px 12px', fontSize: 14 }}
            >
              {METRICS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        )}
        
        <div>
          <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>기간</label>
          <select
            value={hours}
            onChange={e => setHours(Number(e.target.value))}
            style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '8px 12px', fontSize: 14 }}
          >
            <option value={6}>최근 6시간</option>
            <option value={12}>최근 12시간</option>
            <option value={24}>최근 24시간</option>
            <option value={72}>최근 3일</option>
            <option value={168}>최근 7일</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button className="btn btn-primary" onClick={loadChartData} disabled={loading}>
            {loading ? '⟳ 로딩...' : '🔄 새로고침'}
          </button>
        </div>
      </div>

      {/* Chart Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
              background: activeTab === tab.id 
                ? 'linear-gradient(135deg, #1d4ed8, #0e7490)' 
                : '#1e293b',
              color: activeTab === tab.id ? 'white' : '#94a3b8',
              fontSize: 13, fontWeight: 500, transition: 'all 0.2s',
              border: `1px solid ${activeTab === tab.id ? 'transparent' : '#334155'}`,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Charts */}
      <div className="chart-container" style={{ minHeight: 400 }}>
        {loading ? (
          <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 40, animation: 'spin 1s linear infinite' }}>⟳</div>
            <span style={{ color: '#64748b' }}>차트 데이터 분석 중...</span>
          </div>
        ) : (
          <>
            {/* Trend Chart */}
            {activeTab === 'trend' && chartData && (
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{chartData.title}</h3>
                {chartData.stats && (
                  <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                    {Object.entries(chartData.stats).map(([k, v]) => (
                      <div key={k} style={{ background: '#0f172a', borderRadius: 6, padding: '8px 14px', textAlign: 'center' }}>
                        <div style={{ fontSize: 18, fontWeight: 700, color: '#60a5fa' }}>{v}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          {k === 'avg' ? '평균' : k === 'max' ? '최대' : '현재'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <ResponsiveContainer width="100%" height={360}>
                  <AreaChart data={chartData.labels?.map((t, i) => ({
                    time: new Date(t).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
                    value: chartData.datasets?.[0]?.data?.[i],
                  }))}>
                    <defs>
                      <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartData.datasets?.[0]?.borderColor} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={chartData.datasets?.[0]?.borderColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#475569" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                    <YAxis stroke="#475569" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                    {chartData.threshold && (
                      <ReferenceLine y={chartData.threshold} stroke="#ef4444" strokeDasharray="5 5" 
                        label={{ value: `임계값 ${chartData.threshold}`, fill: '#ef4444', fontSize: 11, position: 'insideTopRight' }} />
                    )}
                    <Area type="monotone" dataKey="value" stroke={chartData.datasets?.[0]?.borderColor || '#3b82f6'}
                      fill="url(#grad1)" strokeWidth={2} dot={false}
                      name={chartData.datasets?.[0]?.label || selectedMetric} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Health Chart */}
            {activeTab === 'health' && healthData && (
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>{healthData.title}</h3>
                <ResponsiveContainer width="100%" height={360}>
                  <BarChart data={healthData.labels?.map((label, i) => ({
                    name: label.replace('\n', ' '),
                    score: healthData.datasets?.[0]?.data?.[i],
                    color: healthData.datasets?.[0]?.backgroundColor?.[i],
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#475569" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                    <ReferenceLine y={80} stroke="#22c55e" strokeDasharray="4 4" 
                      label={{ value: '정상기준 80%', fill: '#22c55e', fontSize: 11 }} />
                    <Bar dataKey="score" name="건강도 (%)" radius={[4, 4, 0, 0]}>
                      {healthData.labels?.map((_, i) => (
                        <Cell key={i} fill={healthData.datasets?.[0]?.backgroundColor?.[i] || '#3b82f6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Anomaly Chart */}
            {activeTab === 'anomaly' && anomalyData && (
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{anomalyData.title}</h3>
                <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
                  Isolation Forest 알고리즘으로 이상 데이터를 감지한 결과입니다
                </p>
                {anomalyData.datasets?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={360}>
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="x" name="온도" type="number" stroke="#475569" label={{ value: '온도 (°C)', position: 'bottom', fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis dataKey="y" name="진동" type="number" stroke="#475569" label={{ value: '진동 (mm/s)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                      <Legend />
                      {anomalyData.datasets.map((ds, i) => (
                        <Scatter key={i} name={ds.label} data={ds.data?.slice(0, 300)} 
                          fill={typeof ds.backgroundColor === 'string' ? ds.backgroundColor : '#3b82f6'} />
                      ))}
                    </ScatterChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                    이상 데이터가 없거나 데이터 수집 중입니다
                  </div>
                )}
              </div>
            )}

            {/* Multi Metric Chart */}
            {activeTab === 'multi' && chartData && (
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>{chartData.title}</h3>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
                  여러 센서 지표를 동시에 비교 (각 지표별 정규화 표시)
                </div>
                <ResponsiveContainer width="100%" height={360}>
                  <LineChart data={chartData.labels?.map((t, i) => {
                    const point = { time: new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) }
                    chartData.datasets?.forEach(ds => {
                      point[ds.label] = ds.data?.[i]
                    })
                    return point
                  })}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#475569" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                    <YAxis stroke="#475569" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                    <Legend />
                    {chartData.datasets?.map((ds, i) => (
                      <Line key={i} type="monotone" dataKey={ds.label} stroke={ds.borderColor}
                        dot={false} strokeWidth={2} name={ds.label} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Gauge Chart */}
            {activeTab === 'gauge' && gaugeData && (
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{gaugeData.title}</h3>
                <p style={{ fontSize: 13, color: '#64748b', marginBottom: 24 }}>
                  현재 센서값과 임계값 대비 현황 (임계값의 70% 이상: 주의, 90% 이상: 위험)
                </p>
                <div style={{ maxWidth: 600 }}>
                  {gaugeData.gauges?.map((gauge, i) => (
                    <GaugeBar key={i} gauge={gauge} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
